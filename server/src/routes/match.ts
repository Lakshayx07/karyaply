import { Router } from 'express';
import { z } from 'zod';
import { computeAtsMatch } from '../services/atsMatcher.js';

const router = Router();

const matchSchema = z.object({
  resumeText: z.string().min(10).max(50000),
  jobDescription: z.string().min(10).max(50000),
});

router.post('/', (req, res) => {
  const parsed = matchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide both resumeText and jobDescription (min 10 chars).' });
    return;
  }

  const result = computeAtsMatch(parsed.data.resumeText, parsed.data.jobDescription);
  res.json(result);
});

export default router;
