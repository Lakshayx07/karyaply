import { Router } from 'express';
import { z } from 'zod';
import { generateApplicationAnswer } from '../services/aiService.js';

const router = Router();

const aiAnswerSchema = z.object({
  question: z.string().trim().min(3).max(2000),
  company: z.string().trim().max(150).optional(),
  role: z.string().trim().max(200).optional(),
  jobDescription: z.string().max(20000).optional(),
  profileSummary: z.string().trim().min(10).max(20000),
  provider: z.enum(['gemini', 'openai', 'auto']).optional(),
  apiKey: z.string().trim().max(300).optional(),
  maxWords: z.number().int().min(40).max(400).optional(),
});

router.post('/answer', async (req, res) => {
  const parsed = aiAnswerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid AI request payload', details: parsed.error.flatten() });
    return;
  }

  try {
    const result = await generateApplicationAnswer(parsed.data);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate answer';
    res.status(502).json({ error: message });
  }
});

export default router;
