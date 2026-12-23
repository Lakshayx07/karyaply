import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();

const statusEnum = z.enum(['saved', 'applied', 'oa', 'interview', 'offer', 'rejected']);

const createApplicationSchema = z.object({
  id: z.string().min(1).max(100).optional(),
  company: z.string().trim().min(1).max(150),
  role: z.string().trim().min(1).max(200),
  url: z.string().trim().max(1000).optional(),
  location: z.string().trim().max(150).optional(),
  status: statusEnum.optional(),
  matchScore: z.number().int().min(0).max(100).nullable().optional(),
  notes: z.string().max(4000).optional(),
  appliedAt: z.string().optional(),
});

const updateApplicationSchema = createApplicationSchema.partial();

const bulkSyncSchema = z.object({
  applications: z.array(createApplicationSchema).max(500),
});

interface ApplicationRow {
  id: string;
  user_id: string;
  company: string;
  role: string;
  url: string;
  location: string;
  status: string;
  match_score: number | null;
  notes: string;
  applied_at: string;
  updated_at: string;
}

function toDto(row: ApplicationRow) {
  return {
    id: row.id,
    company: row.company,
    role: row.role,
    url: row.url,
    location: row.location,
    status: row.status,
    matchScore: row.match_score,
    notes: row.notes,
    appliedAt: row.applied_at,
    updatedAt: row.updated_at,
  };
}

const directApplySchema = z.object({
  jobId: z.string().trim().min(1).max(120),
  company: z.string().trim().min(1).max(150),
  role: z.string().trim().min(1).max(200),
  candidateName: z.string().trim().min(1).max(150),
  candidateEmail: z.string().trim().email(),
  candidatePhone: z.string().trim().max(40).optional(),
  resumeFileName: z.string().trim().max(255).optional(),
  profile: z.record(z.unknown()),
  coverNote: z.string().max(4000).optional(),
  matchScore: z.number().int().min(0).max(100).nullable().optional(),
});

// Real in-platform submission endpoint for Karyaply Direct / Campus partner roles
router.post('/direct-apply', (req, res) => {
  const parsed = directApplySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete your name and valid email before applying.', details: parsed.error.flatten() });
    return;
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  runSql(
    `INSERT INTO direct_applications
      (id, job_id, company, role, candidate_name, candidate_email, candidate_phone, resume_file_name, profile_json, cover_note, match_score, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      parsed.data.jobId,
      parsed.data.company,
      parsed.data.role,
      parsed.data.candidateName,
      parsed.data.candidateEmail,
      parsed.data.candidatePhone ?? '',
      parsed.data.resumeFileName ?? '',
      JSON.stringify(parsed.data.profile),
      parsed.data.coverNote ?? '',
      parsed.data.matchScore ?? null,
      now,
    ]
  );

  res.status(201).json({
    ok: true,
    confirmationId: id,
    submittedAt: now,
    message: `Application delivered to ${parsed.data.company} on Karyaply Direct.`,
  });
});

// List submitted direct applications for campus/partner recruiter dashboard verification
router.get('/direct-apply', (_req, res) => {
  const rows = queryAll<{
    id: string;
    job_id: string;
    company: string;
    role: string;
    candidate_name: string;
    candidate_email: string;
    match_score: number | null;
    created_at: string;
  }>(
    'SELECT id, job_id, company, role, candidate_name, candidate_email, match_score, created_at FROM direct_applications ORDER BY created_at DESC LIMIT 50'
  );
  res.json({ submissions: rows });
});

router.get('/', requireAuth, (req: AuthRequest, res) => {
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const rows = statusFilter && statusEnum.safeParse(statusFilter).success
    ? queryAll<ApplicationRow>(
        'SELECT * FROM applications WHERE user_id = ? AND status = ? ORDER BY applied_at DESC',
        [req.userId!, statusFilter]
      )
    : queryAll<ApplicationRow>(
        'SELECT * FROM applications WHERE user_id = ? ORDER BY applied_at DESC',
        [req.userId!]
      );

  res.json({ applications: rows.map(toDto) });
});

router.get('/stats', requireAuth, (req: AuthRequest, res) => {
  const rows = queryAll<{ status: string; count: number }>(
    'SELECT status, COUNT(*) as count FROM applications WHERE user_id = ? GROUP BY status',
    [req.userId!]
  );

  const byStatus: Record<string, number> = {
    saved: 0,
    applied: 0,
    oa: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
  };
  let total = 0;
  for (const r of rows) {
    byStatus[r.status] = Number(r.count);
    total += Number(r.count);
  }

  const avgRow = queryOne<{ avg_score: number | null }>(
    'SELECT AVG(match_score) as avg_score FROM applications WHERE user_id = ? AND match_score IS NOT NULL',
    [req.userId!]
  );

  res.json({
    total,
    byStatus,
    averageMatchScore: avgRow?.avg_score != null ? Math.round(Number(avgRow.avg_score)) : null,
  });
});

router.post('/', requireAuth, (req: AuthRequest, res) => {
  const parsed = createApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid application payload', details: parsed.error.flatten() });
    return;
  }

  const now = new Date().toISOString();
  const id = parsed.data.id || crypto.randomUUID();
  const appliedAt = parsed.data.appliedAt || now;

  runSql(
    `INSERT INTO applications (id, user_id, company, role, url, location, status, match_score, notes, applied_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       company = excluded.company,
       role = excluded.role,
       url = excluded.url,
       location = excluded.location,
       status = excluded.status,
       match_score = excluded.match_score,
       notes = excluded.notes,
       updated_at = excluded.updated_at
     WHERE applications.user_id = excluded.user_id`,
    [
      id,
      req.userId!,
      parsed.data.company,
      parsed.data.role,
      parsed.data.url ?? '',
      parsed.data.location ?? '',
      parsed.data.status ?? 'applied',
      parsed.data.matchScore ?? null,
      parsed.data.notes ?? '',
      appliedAt,
      now,
    ]
  );

  const created = queryOne<ApplicationRow>(
    'SELECT * FROM applications WHERE id = ? AND user_id = ?',
    [id, req.userId!]
  );
  res.status(201).json({ application: created ? toDto(created) : null });
});

router.post('/bulk-sync', requireAuth, (req: AuthRequest, res) => {
  const parsed = bulkSyncSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid sync payload', details: parsed.error.flatten() });
    return;
  }

  const now = new Date().toISOString();
  for (const app of parsed.data.applications) {
    const id = app.id || crypto.randomUUID();
    runSql(
      `INSERT INTO applications (id, user_id, company, role, url, location, status, match_score, notes, applied_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         company = excluded.company,
         role = excluded.role,
         url = excluded.url,
         location = excluded.location,
         status = excluded.status,
         match_score = excluded.match_score,
         notes = excluded.notes,
         updated_at = excluded.updated_at
       WHERE applications.user_id = excluded.user_id`,
      [
        id,
        req.userId!,
        app.company,
        app.role,
        app.url ?? '',
        app.location ?? '',
        app.status ?? 'applied',
        app.matchScore ?? null,
        app.notes ?? '',
        app.appliedAt || now,
        now,
      ]
    );
  }

  const allRows = queryAll<ApplicationRow>(
    'SELECT * FROM applications WHERE user_id = ? ORDER BY applied_at DESC',
    [req.userId!]
  );
  res.json({ applications: allRows.map(toDto) });
});

router.patch('/:id', requireAuth, (req: AuthRequest, res) => {
  const parsed = updateApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload', details: parsed.error.flatten() });
    return;
  }

  const existing = queryOne<ApplicationRow>(
    'SELECT * FROM applications WHERE id = ? AND user_id = ?',
    [String(req.params.id), req.userId!]
  );
  if (!existing) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }

  const now = new Date().toISOString();
  runSql(
    `UPDATE applications
     SET company = ?, role = ?, url = ?, location = ?, status = ?, match_score = ?, notes = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`,
    [
      parsed.data.company ?? existing.company,
      parsed.data.role ?? existing.role,
      parsed.data.url ?? existing.url,
      parsed.data.location ?? existing.location,
      parsed.data.status ?? existing.status,
      parsed.data.matchScore !== undefined ? parsed.data.matchScore : existing.match_score,
      parsed.data.notes ?? existing.notes,
      now,
      existing.id,
      req.userId!,
    ]
  );

  const updated = queryOne<ApplicationRow>(
    'SELECT * FROM applications WHERE id = ? AND user_id = ?',
    [existing.id, req.userId!]
  );
  res.json({ application: updated ? toDto(updated) : null });
});

router.delete('/:id', requireAuth, (req: AuthRequest, res) => {
  const existing = queryOne<{ id: string }>(
    'SELECT id FROM applications WHERE id = ? AND user_id = ?',
    [String(req.params.id), req.userId!]
  );
  if (!existing) {
    res.status(404).json({ error: 'Application not found' });
    return;
  }

  runSql('DELETE FROM applications WHERE id = ? AND user_id = ?', [existing.id, req.userId!]);
  res.json({ deleted: true });
});

export default router;
