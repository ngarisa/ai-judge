import { Router } from 'express';
import { z } from 'zod';
import OpenAI from 'openai';
import { prisma } from '../db.js';
import { calculateCost } from '../utils/costCalculator.js';
const VALID_VERDICTS = ['pass', 'fail', 'inconclusive'] as const;
type Verdict = (typeof VALID_VERDICTS)[number];
type EvaluationStatus = 'completed' | 'failed';

export const evaluationsRouter = Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Helper to extract JSON from LLM response
function extractJSON(text: string): { verdict: Verdict; reasoning: string } | null {
  try {
    // Try parsing the whole text first
    const parsed = JSON.parse(text);
    if (parsed.verdict && parsed.reasoning) {
      return {
        verdict: parsed.verdict as Verdict,
        reasoning: parsed.reasoning,
      };
    }
  } catch {
    // Try to find JSON object in the text
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      try {
        const jsonStr = text.substring(firstBrace, lastBrace + 1);
        const parsed = JSON.parse(jsonStr);
        if (parsed.verdict && parsed.reasoning) {
          return {
            verdict: parsed.verdict as Verdict,
            reasoning: parsed.reasoning,
          };
        }
      } catch {
        // Failed to parse
      }
    }
  }
  return null;
}

// Helper to build LLM prompt
function buildPrompt(
  questionText: string,
  questionType: string,
  answer: { choice: string | null; reasoning: string | null }
): string {
  return `{
  "questionText": ${JSON.stringify(questionText)},
  "questionType": ${JSON.stringify(questionType)},
  "answer": {
    "choice": ${answer.choice ? JSON.stringify(answer.choice) : 'null'},
    "reasoning": ${answer.reasoning ? JSON.stringify(answer.reasoning) : 'null'}
  }
}

Return ONLY strict JSON with this TypeScript type:
type Verdict = "pass" | "fail" | "inconclusive";
interface Result { verdict: Verdict; reasoning: string; }`;
}

evaluationsRouter.post('/queues/:queueId/run-evaluations', async (req, res) => {
  try {
    const { queueId } = req.params;
    const { retryFailed = false } = z.object({ retryFailed: z.boolean().optional() }).parse(req.body);

    if (!process.env.OPENAI_API_KEY) {
      res.status(500).json({ error: 'OPENAI_API_KEY not configured' });
      return;
    }

    // Get all submissions for this queue
    const submissions = await prisma.submission.findMany({
      where: { queueId },
      include: {
        questions: {
          include: {
            questionTemplate: true,
          },
        },
        answers: true,
      },
    });

    // Build evaluation tasks
    const tasks: Array<{
      submissionId: string;
      questionTemplateId: string;
      judgeId: string;
      questionText: string;
      questionType: string;
      answer: { choice: string | null; reasoning: string | null };
      judge: { systemPrompt: string; targetModel: string };
    }> = [];

    for (const submission of submissions) {
      for (const sq of submission.questions) {
        // Get active judge assignments for this question in this queue
        const assignments = await prisma.questionJudgeAssignment.findMany({
          where: {
            queueId,
            questionTemplateId: sq.questionTemplateId,
            active: true,
          },
          include: {
            judge: true,
          },
        });

        for (const assignment of assignments) {
          // Check if evaluation already exists
          if (!retryFailed) {
            const existing = await prisma.evaluation.findUnique({
              where: {
                submissionId_questionTemplateId_judgeId: {
                  submissionId: submission.id,
                  questionTemplateId: sq.questionTemplateId,
                  judgeId: assignment.judgeId,
                },
              },
            });

            if (existing && existing.status === 'completed') {
              continue; // Skip if already completed
            }
          }

          // Find the answer for this question
          const answer = submission.answers.find(
            a => a.questionTemplateId === sq.questionTemplateId
          ) || { choice: null, reasoning: null };

          tasks.push({
            submissionId: submission.id,
            questionTemplateId: sq.questionTemplateId,
            judgeId: assignment.judgeId,
            questionText: sq.questionTemplate.questionText,
            questionType: sq.questionTemplate.questionType,
            answer: {
              choice: answer.choice,
              reasoning: answer.reasoning,
            },
            judge: {
              systemPrompt: assignment.judge.systemPrompt,
              targetModel: assignment.judge.targetModel,
            },
          });
        }
      }
    }

    let completed = 0;
    let failed = 0;

    // Execute tasks sequentially to avoid rate limits
    for (const task of tasks) {
      try {
        const systemMessage = `You are an AI judge that evaluates annotation quality. Use the rubric below to decide if the answer passes, fails, or is inconclusive.

RUBRIC:
${task.judge.systemPrompt}`;

        const userMessage = buildPrompt(task.questionText, task.questionType, task.answer);

        const response = await openai.chat.completions.create({
          model: task.judge.targetModel,
          messages: [
            { role: 'system', content: systemMessage },
            { role: 'user', content: userMessage },
          ],
          temperature: 0,
          response_format: { type: 'json_object' },
        });

        const content = response.choices[0]?.message?.content || '';
        const result = extractJSON(content);

        if (!result) {
          throw new Error('Failed to parse JSON from LLM response');
        }

        // Validate verdict
        if (!VALID_VERDICTS.includes(result.verdict)) {
          throw new Error(`Invalid verdict: ${result.verdict}`);
        }

        // Extract token usage
        const usage = response.usage;
        const promptTokens = usage?.prompt_tokens || 0;
        const completionTokens = usage?.completion_tokens || 0;
        const totalTokens = usage?.total_tokens || 0;
        const cost = calculateCost(task.judge.targetModel, promptTokens, completionTokens);

        await prisma.evaluation.upsert({
          where: {
            submissionId_questionTemplateId_judgeId: {
              submissionId: task.submissionId,
              questionTemplateId: task.questionTemplateId,
              judgeId: task.judgeId,
            },
          },
          update: {
            verdict: result.verdict,
            reasoning: result.reasoning,
            status: 'completed',
            rawResponse: JSON.stringify(response),
            promptTokens,
            completionTokens,
            totalTokens,
            cost,
          },
          create: {
            submissionId: task.submissionId,
            queueId,
            questionTemplateId: task.questionTemplateId,
            judgeId: task.judgeId,
            verdict: result.verdict,
            reasoning: result.reasoning,
            status: 'completed',
            rawResponse: JSON.stringify(response),
            promptTokens,
            completionTokens,
            totalTokens,
            cost,
          },
        });

        completed++;
      } catch (error) {
        console.error('Evaluation error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';

        await prisma.evaluation.upsert({
          where: {
            submissionId_questionTemplateId_judgeId: {
              submissionId: task.submissionId,
              questionTemplateId: task.questionTemplateId,
              judgeId: task.judgeId,
            },
          },
          update: {
            verdict: 'inconclusive',
            reasoning: `Error: ${errorMessage}`,
            status: 'failed',
            rawResponse: JSON.stringify({ error: errorMessage }),
          },
          create: {
            submissionId: task.submissionId,
            queueId,
            questionTemplateId: task.questionTemplateId,
            judgeId: task.judgeId,
            verdict: 'inconclusive',
            reasoning: `Error: ${errorMessage}`,
            status: 'failed',
            rawResponse: JSON.stringify({ error: errorMessage }),
          },
        });

        failed++;
      }
    }

    res.json({
      planned: tasks.length,
      completed,
      failed,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid request data', details: error.errors });
      return;
    }
    console.error('Error running evaluations:', error);
    res.status(500).json({ error: 'Failed to run evaluations' });
  }
});

evaluationsRouter.get('/cost-stats', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all evaluations from today
    const todayEvaluations = await prisma.evaluation.findMany({
      where: {
        createdAt: {
          gte: today,
        },
        status: 'completed',
      },
      include: {
        judge: {
          select: {
            id: true,
            name: true,
            active: true,
          },
        },
      },
    });

    // Calculate totals
    const totalTokens = todayEvaluations.reduce((sum, e) => sum + (e.totalTokens || 0), 0);
    const totalCost = todayEvaluations.reduce((sum, e) => sum + (e.cost || 0), 0);

    // Cost per judge
    const costPerJudge = todayEvaluations.reduce((acc, e) => {
      const judgeId = e.judgeId;
      const judgeName = e.judge.name;
      if (!acc[judgeId]) {
        acc[judgeId] = {
          judgeId,
          judgeName,
          totalCost: 0,
          evaluationCount: 0,
        };
      }
      acc[judgeId].totalCost += e.cost || 0;
      acc[judgeId].evaluationCount += 1;
      return acc;
    }, {} as Record<string, { judgeId: string; judgeName: string; totalCost: number; evaluationCount: number }>);

    const costPerJudgeArray = Object.values(costPerJudge).map(judge => ({
      judgeId: judge.judgeId,
      judgeName: judge.judgeName,
      totalCost: judge.totalCost,
      averageCost: judge.evaluationCount > 0 ? judge.totalCost / judge.evaluationCount : 0,
      evaluationCount: judge.evaluationCount,
    }));

    // Average cost per submission
    const submissions = await prisma.submission.findMany({
      where: {
        id: {
          in: Array.from(new Set(todayEvaluations.map(e => e.submissionId))),
        },
      },
    });

    const costPerSubmission = submissions.map(submission => {
      const submissionEvaluations = todayEvaluations.filter(e => e.submissionId === submission.id);
      const submissionCost = submissionEvaluations.reduce((sum, e) => sum + (e.cost || 0), 0);
      return {
        submissionId: submission.id,
        cost: submissionCost,
      };
    });

    const averageCostPerSubmission =
      costPerSubmission.length > 0
        ? costPerSubmission.reduce((sum, s) => sum + s.cost, 0) / costPerSubmission.length
        : 0;

    // Count active judges (judges that are currently active, not just those with evaluations today)
    const activeJudgesCount = await prisma.judge.count({
      where: {
        active: true,
      },
    });

    res.json({
      today: {
        totalTokens,
        totalCost: totalCost, // Keep full precision
        dollarsSpent: totalCost,
      },
      costPerJudge: costPerJudgeArray,
      averageCostPerSubmission: averageCostPerSubmission,
      activeJudgesCount,
    });
  } catch (error) {
    console.error('Error fetching cost stats:', error);
    res.status(500).json({ error: 'Failed to fetch cost statistics' });
  }
});

evaluationsRouter.get('/', async (req, res) => {
  try {
    const judgeIds = req.query.judgeIds ? (req.query.judgeIds as string).split(',') : undefined;
    const questionTemplateIds = req.query.questionTemplateIds
      ? (req.query.questionTemplateIds as string).split(',')
      : undefined;
    const verdicts = req.query.verdicts
      ? (req.query.verdicts as string).split(',') as Verdict[]
      : undefined;
    const queueId = req.query.queueId as string | undefined;

    const where: any = {};
    if (judgeIds) where.judgeId = { in: judgeIds };
    if (questionTemplateIds) where.questionTemplateId = { in: questionTemplateIds };
    if (verdicts) where.verdict = { in: verdicts };
    if (queueId) where.queueId = queueId;

    const evaluations = await prisma.evaluation.findMany({
      where,
      include: {
        judge: {
          select: {
            id: true,
            name: true,
          },
        },
        questionTemplate: {
          select: {
            id: true,
            questionText: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const total = evaluations.length;
    const passCount = evaluations.filter(e => e.verdict === 'pass').length;
    const failCount = evaluations.filter(e => e.verdict === 'fail').length;
    const inconclusiveCount = evaluations.filter(e => e.verdict === 'inconclusive').length;
    const passRate = total > 0 ? (passCount / total) * 100 : 0;

    res.json({
      evaluations: evaluations.map(e => ({
        id: e.id,
        submissionId: e.submissionId,
        queueId: e.queueId,
        questionTemplateId: e.questionTemplateId,
        judge: {
          id: e.judge.id,
          name: e.judge.name,
        },
        verdict: e.verdict,
        reasoning: e.reasoning,
        createdAt: e.createdAt,
        submissionMeta: {
          submissionId: e.submissionId,
        },
        questionMeta: {
          id: e.questionTemplate.id,
          questionText: e.questionTemplate.questionText,
        },
      })),
      summary: {
        total,
        passCount,
        failCount,
        inconclusiveCount,
        passRate: Math.round(passRate * 100) / 100,
      },
    });
  } catch (error) {
    console.error('Error fetching evaluations:', error);
    res.status(500).json({ error: 'Failed to fetch evaluations' });
  }
});

