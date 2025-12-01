import { Router } from 'express';
import { prisma } from '../db.js';

export const questionTemplatesRouter = Router();

questionTemplatesRouter.get('/', async (req, res) => {
  try {
    const questionTemplates = await prisma.questionTemplate.findMany({
      orderBy: { id: 'asc' },
    });
    res.json(questionTemplates);
  } catch (error) {
    console.error('Error fetching question templates:', error);
    res.status(500).json({ error: 'Failed to fetch question templates' });
  }
});

