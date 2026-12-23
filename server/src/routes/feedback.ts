import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();

const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1500).optional(),
  userName: z.string().trim().max(120).optional(),
  userEmail: z.string().trim().max(180).optional(),
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendFeedbackEmail(params: {
  id: string;
  userName: string;
  userEmail: string;
  rating: number;
  comment: string;
  createdAt: string;
}): Promise<{ emailSent: boolean; emailStatus: 'sent' | 'not_configured' | 'failed'; emailError?: string }> {
  if (!config.resendApiKey) {
    return { emailSent: false, emailStatus: 'not_configured' };
  }

  const starsVisual = '★'.repeat(params.rating) + '☆'.repeat(5 - params.rating);
  const shortRef = params.id.slice(0, 6).toUpperCase();
  const formattedDate = new Date(params.createdAt).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  // Unique ref in subject prevents Gmail from collapsing separate feedbacks into one thread
  const subject = `Karyaply Feedback: ${params.userName} Rate ${params.rating} star (#${shortRef})`;

  const reviewText = params.comment ? params.comment : '(No written review provided)';

  const textBody = [
    `${params.userName} Rate ${params.rating} star (${starsVisual})`,
    '',
    `Review / Feedback:`,
    reviewText,
    '',
    `User Name: ${params.userName}`,
    `User Email: ${params.userEmail || 'Not provided'}`,
    `Time: ${formattedDate} IST`,
    `Ref: #${shortRef}`,
  ].join('\n');

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#fbfbfd;border:1px solid #e5e7eb;border-radius:16px;color:#1d1d1f;">
      <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#0071e3;">New Karyaply Feedback · #${shortRef}</p>
      <h2 style="margin:8px 0 4px;font-size:22px;line-height:1.25;">${escapeHtml(params.userName)} Rate ${params.rating} star</h2>
      <p style="margin:0 0 18px;font-size:20px;color:#f59e0b;letter-spacing:2px;">${starsVisual}</p>
      <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;margin-bottom:18px;">
        <p style="margin:0 0 6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#6e6e73;">Written Review</p>
        <p style="margin:0;font-size:15px;line-height:1.6;white-space:pre-wrap;color:#1d1d1f;">${escapeHtml(reviewText)}</p>
      </div>
      <p style="margin:0;font-size:12.5px;color:#6e6e73;">
        <strong>From:</strong> ${escapeHtml(params.userName)} (${escapeHtml(params.userEmail || 'No email')})<br/>
        <strong>Submitted:</strong> ${escapeHtml(formattedDate)} IST
      </p>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.resendApiKey}`,
      },
      body: JSON.stringify({
        from: config.emailFrom,
        to: [config.feedbackToEmail],
        reply_to: params.userEmail || undefined,
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('[feedback email error]', res.status, errText.slice(0, 260));
      return { emailSent: false, emailStatus: 'failed', emailError: errText.slice(0, 160) };
    }
    return { emailSent: true, emailStatus: 'sent' };
  } catch (err) {
    console.error('[feedback email exception]', err);
    return { emailSent: false, emailStatus: 'failed', emailError: err instanceof Error ? err.message : 'Network error' };
  }
}

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  const parsed = feedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select a star rating between 1 and 5.' });
    return;
  }

  const dbUser = queryOne<{ name: string; email: string }>(
    'SELECT name, email FROM users WHERE id = ?',
    [req.userId!]
  );

  const userName = dbUser?.name || parsed.data.userName || 'Student User';
  const userEmail = dbUser?.email || req.userEmail || parsed.data.userEmail || '';
  const comment = parsed.data.comment ?? '';
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  runSql(
    'INSERT INTO feedback (id, rating, comment, user_name, user_email, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, parsed.data.rating, comment, userName, userEmail, now]
  );

  const emailResult = await sendFeedbackEmail({
    id,
    userName,
    userEmail,
    rating: parsed.data.rating,
    comment,
    createdAt: now,
  });

  res.status(201).json({
    ok: true,
    id,
    createdAt: now,
    recipient: config.feedbackToEmail,
    formattedMessage: `${userName} Rate ${parsed.data.rating} star${comment ? ` — ${comment}` : ''}`,
    ...emailResult,
  });
});

router.get('/', (_req, res) => {
  const items = queryAll<{
    id: string;
    rating: number;
    comment: string;
    user_name: string;
    user_email: string;
    created_at: string;
  }>(
    'SELECT id, rating, comment, user_name, user_email, created_at FROM feedback ORDER BY created_at DESC LIMIT 50'
  );

  const summary = queryOne<{ count: number; avg_rating: number | null }>(
    'SELECT COUNT(*) as count, AVG(rating) as avg_rating FROM feedback'
  );

  res.json({
    count: Number(summary?.count ?? 0),
    averageRating: summary?.avg_rating != null ? Number(Number(summary.avg_rating).toFixed(1)) : null,
    recipient: config.feedbackToEmail,
    emailConfigured: Boolean(config.resendApiKey),
    items,
  });
});

export default router;
