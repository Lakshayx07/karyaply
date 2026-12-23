import { Router } from 'express';
import { z } from 'zod';
import { queryOne, runSql } from '../db.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();

const upsertProfileSchema = z.object({
  profile: z.record(z.unknown()),
  resumeText: z.string().max(50000).optional(),
});

interface ProfileRow {
  user_id: string;
  profile_json: string;
  resume_text: string;
  updated_at: string;
}

router.get('/', requireAuth, (req: AuthRequest, res) => {
  const row = queryOne<ProfileRow>('SELECT * FROM profiles WHERE user_id = ?', [req.userId!]);
  if (!row) {
    res.json({ profile: null, resumeText: '', updatedAt: null });
    return;
  }

  res.json({
    profile: JSON.parse(row.profile_json),
    resumeText: row.resume_text,
    updatedAt: row.updated_at,
  });
});

router.put('/', requireAuth, (req: AuthRequest, res) => {
  const parsed = upsertProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile payload', details: parsed.error.flatten() });
    return;
  }

  const now = new Date().toISOString();
  const profileJson = JSON.stringify(parsed.data.profile);
  const resumeText = parsed.data.resumeText ?? '';

  runSql(
    `INSERT INTO profiles (user_id, profile_json, resume_text, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       profile_json = excluded.profile_json,
       resume_text = excluded.resume_text,
       updated_at = excluded.updated_at`,
    [req.userId!, profileJson, resumeText, now]
  );

  res.json({ saved: true, updatedAt: now });
});

export default router;
