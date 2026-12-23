import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.resolve(rootDir, '.env') });

export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'karyaply-dev-secret-change-in-production',
  dbPath: path.resolve(rootDir, process.env.DB_PATH || './data/karyaply.sqlite'),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:4173,http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  resendApiKey: process.env.RESEND_API_KEY || '',
  feedbackToEmail: process.env.FEEDBACK_TO_EMAIL || 'collageadda1@gmail.com',
  emailFrom: process.env.EMAIL_FROM || 'Karyaply <onboarding@resend.dev>',
  isProd: process.env.NODE_ENV === 'production',
};

if (config.isProd && config.jwtSecret === 'karyaply-dev-secret-change-in-production') {
  throw new Error('JWT_SECRET must be set in production.');
}
