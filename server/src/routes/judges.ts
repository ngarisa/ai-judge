import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';

export const judgesRouter = Router();

const CreateJudgeSchema = z.object({
  name: z.string().min(1),
  systemPrompt: z.string().min(1),
  targetModel: z.string().default('gpt-4o-mini'),
  active: z.boolean().default(true),
});

const UpdateJudgeSchema = z.object({
  name: z.string().min(1).optional(),
  systemPrompt: z.string().min(1).optional(),
  targetModel: z.string().optional(),
  active: z.boolean().optional(),
});

judgesRouter.get('/', async (req, res) => {
  try {
    const judges = await prisma.judge.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(judges);
  } catch (error) {
    console.error('Error fetching judges:', error);
    res.status(500).json({ error: 'Failed to fetch judges' });
  }
});

judgesRouter.post('/', async (req, res) => {
  try {
    const data = CreateJudgeSchema.parse(req.body);
    const judge = await prisma.judge.create({ data });
    res.json(judge);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid judge data', details: error.errors });
      return;
    }
    console.error('Error creating judge:', error);
    res.status(500).json({ error: 'Failed to create judge' });
  }
});

judgesRouter.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const data = UpdateJudgeSchema.parse(req.body);
    const judge = await prisma.judge.update({
      where: { id },
      data,
    });
    res.json(judge);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid judge data', details: error.errors });
      return;
    }
    if (error instanceof Error && error.message.includes('Record to update does not exist')) {
      res.status(404).json({ error: 'Judge not found' });
      return;
    }
    console.error('Error updating judge:', error);
    res.status(500).json({ error: 'Failed to update judge' });
  }
});

judgesRouter.patch('/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    const judge = await prisma.judge.findUnique({ where: { id } });
    if (!judge) {
      res.status(404).json({ error: 'Judge not found' });
      return;
    }
    const updated = await prisma.judge.update({
      where: { id },
      data: { active: !judge.active },
    });
    res.json(updated);
  } catch (error) {
    console.error('Error toggling judge:', error);
    res.status(500).json({ error: 'Failed to toggle judge' });
  }
});

