import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { queryOne, runSql } from '../db.js';
import { requireAuth, signToken, type AuthRequest } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

const googleCredentialSchema = z.object({
  credential: z.string().min(20),
});

const googleDemoSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
});

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  avatar_url?: string;
  auth_provider?: string;
  created_at: string;
}

function serializeUser(u: UserRow) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    picture: u.avatar_url || '',
    provider: u.auth_provider || 'email',
    createdAt: u.created_at,
  };
}

function upsertOAuthUser(params: {
  name: string;
  email: string;
  picture: string;
  provider: 'google' | 'google-demo';
}): UserRow {
  const existing = queryOne<UserRow>('SELECT * FROM users WHERE email = ?', [params.email]);
  if (existing) {
    runSql(
      'UPDATE users SET name = ?, avatar_url = ?, auth_provider = ? WHERE id = ?',
      [params.name || existing.name, params.picture || existing.avatar_url || '', params.provider, existing.id]
    );
    return queryOne<UserRow>('SELECT * FROM users WHERE id = ?', [existing.id])!;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  runSql(
    'INSERT INTO users (id, name, email, password_hash, avatar_url, auth_provider, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, params.name, params.email, '!oauth-user!', params.picture, params.provider, now]
  );
  return queryOne<UserRow>('SELECT * FROM users WHERE id = ?', [id])!;
}

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration input', details: parsed.error.flatten() });
    return;
  }

  const { name, email, password } = parsed.data;
  const existing = queryOne<{ id: string }>('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const id = crypto.randomUUID();
  const passwordHash = await bcrypt.hash(password, 10);
  const now = new Date().toISOString();

  runSql(
    'INSERT INTO users (id, name, email, password_hash, avatar_url, auth_provider, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, name, email, passwordHash, '', 'email', now]
  );

  const token = signToken(id, email);
  res.status(201).json({
    token,
    user: { id, name, email, picture: '', provider: 'email', createdAt: now },
  });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid email or password' });
    return;
  }

  const { email, password } = parsed.data;
  const user = queryOne<UserRow>('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = signToken(user.id, user.email);
  res.json({ token, user: serializeUser(user) });
});

// Real Google Identity Services ID-token verification
router.post('/google', async (req, res) => {
  const parsed = googleCredentialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Missing Google credential token' });
    return;
  }

  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(parsed.data.credential)}`
    );
    if (!verifyRes.ok) {
      res.status(401).json({ error: 'Invalid Google sign-in token' });
      return;
    }

    const payload = (await verifyRes.json()) as {
      aud?: string;
      iss?: string;
      exp?: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
      picture?: string;
    };

    const validIssuer =
      payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
    if (!validIssuer) {
      res.status(401).json({ error: 'Invalid Google token issuer' });
      return;
    }

    if (payload.exp && Number(payload.exp) * 1000 < Date.now()) {
      res.status(401).json({ error: 'Google sign-in token has expired' });
      return;
    }

    if (!payload.email || (payload.email_verified !== 'true' && payload.email_verified !== true)) {
      res.status(401).json({ error: 'Google account email is not verified' });
      return;
    }

    if (config.googleClientId && payload.aud !== config.googleClientId) {
      res.status(401).json({ error: 'Google token audience does not match GOOGLE_CLIENT_ID' });
      return;
    }

    const user = upsertOAuthUser({
      name: payload.name || payload.email.split('@')[0],
      email: payload.email.toLowerCase(),
      picture: payload.picture || '',
      provider: 'google',
    });

    const token = signToken(user.id, user.email);
    res.json({ token, user: serializeUser(user) });
  } catch {
    res.status(502).json({ error: 'Could not verify Google token right now' });
  }
});

// Local/dev Google sign-in preview when GOOGLE_CLIENT_ID is not yet configured
router.post('/google-demo', (req, res) => {
  if (config.isProd) {
    res.status(403).json({ error: 'Demo Google sign-in is disabled in production' });
    return;
  }

  const parsed = googleDemoSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid demo account input' });
    return;
  }

  const email = parsed.data.email || 'student@gmail.com';
  const name = parsed.data.name || email.split('@')[0];

  const user = upsertOAuthUser({
    name,
    email,
    picture: '',
    provider: 'google-demo',
  });

  const token = signToken(user.id, user.email);
  res.json({ token, user: serializeUser(user) });
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  const user = queryOne<UserRow>('SELECT * FROM users WHERE id = ?', [req.userId!]);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({ user: serializeUser(user) });
});

export default router;
