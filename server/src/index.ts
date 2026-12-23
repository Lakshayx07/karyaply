import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { config } from './config.js';
import { initDatabase } from './db.js';
import aiRoutes from './routes/ai.js';
import applicationsRoutes from './routes/applications.js';
import authRoutes from './routes/auth.js';
import feedbackRoutes from './routes/feedback.js';
import matchRoutes from './routes/match.js';
import profileRoutes from './routes/profile.js';

async function start(): Promise<void> {
  await initDatabase();

  const app = express();
  app.use(
    helmet({
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (origin.startsWith('chrome-extension://')) return callback(null, true);
        if (config.allowedOrigins.includes(origin)) return callback(null, true);
        callback(null, !config.isProd);
      },
      credentials: true,
    })
  );

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 200,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'karyaply-server', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/applications', applicationsRoutes);
  app.use('/api/match', matchRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/feedback', feedbackRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[server error]', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(config.port, () => {
    console.log(`Karyaply API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
