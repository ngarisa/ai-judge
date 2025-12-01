import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';

export const submissionsRouter = Router();

// Support both formats: q_template and data for questions
const QuestionSchema = z.union([
  z.object({
    q_template: z.object({
      id: z.string(),
      questionType: z.string(),
      questionText: z.string(),
    }),
    rev: z.number(),
  }),
  z.object({
    data: z.object({
      id: z.string(),
      questionType: z.string(),
      questionText: z.string(),
    }),
    rev: z.number(),
  }),
]);

// Support flexible answer formats: array or object, with various field names
const AnswerValueSchema = z.object({
  choice: z.string().nullable().optional(),
  choices: z.array(z.string()).nullable().optional(),
  text: z.string().nullable().optional(),
  reasoning: z.string().nullable().optional(),
  rationale: z.string().nullable().optional(),
}).passthrough(); // Allow additional fields

const AnswersSchema = z.union([
  z.array(z.object({
    questionTemplateId: z.string(),
  }).merge(AnswerValueSchema)),
  z.record(z.string(), AnswerValueSchema),
]);

const SubmissionSchema = z.object({
  id: z.string(),
  queueId: z.string(),
  labelingTaskId: z.string(),
  createdAt: z.number(),
  questions: z.array(QuestionSchema),
  answers: AnswersSchema,
});

const UploadSchema = z.array(SubmissionSchema);

submissionsRouter.post('/upload', async (req, res) => {
  try {
    const data = UploadSchema.parse(req.body);

    let submissionsInserted = 0;
    let questionsUpserted = 0;
    let answersInserted = 0;

    for (const submission of data) {
      // Upsert Submission
      await prisma.submission.upsert({
        where: { id: submission.id },
        update: {
          queueId: submission.queueId,
          labelingTaskId: submission.labelingTaskId,
          createdAt: new Date(submission.createdAt),
        },
        create: {
          id: submission.id,
          queueId: submission.queueId,
          labelingTaskId: submission.labelingTaskId,
          createdAt: new Date(submission.createdAt),
        },
      });
      submissionsInserted++;

      // Upsert QuestionTemplates
      for (const q of submission.questions) {
        // Handle both q_template and data formats
        const qTemplate = 'q_template' in q ? q.q_template : q.data;
        const questionId = qTemplate.id;

        await prisma.questionTemplate.upsert({
          where: { id: questionId },
          update: {
            questionType: qTemplate.questionType,
            questionText: qTemplate.questionText,
          },
          create: {
            id: questionId,
            questionType: qTemplate.questionType,
            questionText: qTemplate.questionText,
          },
        });
        questionsUpserted++;

        // Insert SubmissionQuestion
        await prisma.submissionQuestion.upsert({
          where: {
            submissionId_questionTemplateId_rev: {
              submissionId: submission.id,
              questionTemplateId: questionId,
              rev: q.rev,
            },
          },
          update: {},
          create: {
            submissionId: submission.id,
            questionTemplateId: questionId,
            rev: q.rev,
          },
        });
      }

      // Insert Answers - handle both array and object formats
      const answersArray = Array.isArray(submission.answers)
        ? submission.answers
        : Object.entries(submission.answers).map(([questionTemplateId, answer]: [string, any]) => ({
            questionTemplateId,
            ...answer,
          }));

      for (const answer of answersArray) {
        // Normalize answer fields - handle various formats
        const choice = answer.choice || (answer.choices ? JSON.stringify(answer.choices) : null);
        const reasoning = answer.reasoning || answer.rationale || answer.text || null;

        await prisma.answer.create({
          data: {
            submissionId: submission.id,
            questionTemplateId: answer.questionTemplateId,
            choice,
            reasoning,
            raw: JSON.stringify(answer),
          },
        });
        answersInserted++;
      }
    }

    res.json({
      submissionsInserted,
      questionsUpserted,
      answersInserted,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid submission data', details: error.errors });
      return;
    }
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload submissions' });
  }
});


