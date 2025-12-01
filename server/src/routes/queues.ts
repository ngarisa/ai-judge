import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';

export const queuesRouter = Router();

queuesRouter.get('/', async (req, res) => {
  try {
    const queues = await prisma.submission.groupBy({
      by: ['queueId'],
      _count: {
        id: true,
      },
    });

    const result = queues.map(q => ({
      queueId: q.queueId,
      submissionCount: q._count.id,
    }));

    res.json(result);
  } catch (error) {
    console.error('Error fetching queues:', error);
    res.status(500).json({ error: 'Failed to fetch queues' });
  }
});

queuesRouter.get('/:queueId/questions', async (req, res) => {
  try {
    const { queueId } = req.params;

    // Get all unique question templates for this queue
    const submissionQuestions = await prisma.submissionQuestion.findMany({
      where: {
        submission: {
          queueId,
        },
      },
      include: {
        questionTemplate: true,
      },
      distinct: ['questionTemplateId'],
    });

    // Get all judge assignments for these questions in this queue
    const assignments = await prisma.questionJudgeAssignment.findMany({
      where: {
        queueId,
        active: true,
      },
      include: {
        judge: true,
      },
    });

    const assignmentsByQuestion = assignments.reduce((acc, assignment) => {
      if (!acc[assignment.questionTemplateId]) {
        acc[assignment.questionTemplateId] = [];
      }
      acc[assignment.questionTemplateId].push({
        id: assignment.judgeId,
        name: assignment.judge.name,
      });
      return acc;
    }, {} as Record<string, Array<{ id: string; name: string }>>);

    const result = submissionQuestions.map(sq => ({
      id: sq.questionTemplate.id,
      questionType: sq.questionTemplate.questionType,
      questionText: sq.questionTemplate.questionText,
      assignedJudges: assignmentsByQuestion[sq.questionTemplateId] || [],
    }));

    res.json(result);
  } catch (error) {
    console.error('Error fetching queue questions:', error);
    res.status(500).json({ error: 'Failed to fetch queue questions' });
  }
});

queuesRouter.post('/:queueId/questions/:questionTemplateId/assignments', async (req, res) => {
  try {
    const { queueId, questionTemplateId } = req.params;
    const { judgeIds } = z.object({ judgeIds: z.array(z.string()) }).parse(req.body);

    // Deactivate all existing assignments for this question+queue
    await prisma.questionJudgeAssignment.updateMany({
      where: {
        queueId,
        questionTemplateId,
        active: true,
      },
      data: {
        active: false,
      },
    });

    // Create new active assignments
    for (const judgeId of judgeIds) {
      await prisma.questionJudgeAssignment.upsert({
        where: {
          queueId_questionTemplateId_judgeId: {
            queueId,
            questionTemplateId,
            judgeId,
          },
        },
        update: {
          active: true,
        },
        create: {
          queueId,
          questionTemplateId,
          judgeId,
          active: true,
        },
      });
    }

    res.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid assignment data', details: error.errors });
      return;
    }
    console.error('Error assigning judges:', error);
    res.status(500).json({ error: 'Failed to assign judges' });
  }
});

