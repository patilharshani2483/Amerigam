import 'dotenv/config';
import { z } from 'zod';

// On Vercel the connected database may expose its URL under another name (Vercel Postgres / Neon).
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || '';
}
if (!process.env.DATABASE_URL_UNPOOLED) {
  process.env.DATABASE_URL_UNPOOLED = process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL;
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.string().default('info'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  MAX_ACTIVE_HEADLINES: z.coerce.number().int().positive().default(10),
  STARTING_CREDITS: z.coerce.number().int().nonnegative().default(1500),
  UPLOAD_DIR: z.string().default('uploads'),
  // Real e-mail (tickets, passes). Gmail: SMTP_HOST=smtp.gmail.com, SMTP_PORT=465, SMTP_USER=you@gmail.com,
  // SMTP_PASS=a 16-character App Password. Leave empty to keep e-mail off (the in-app Mailbox still works).
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  MAIL_FROM: z.string().optional().default(''),
  // Public address of the site, used for links and QR codes in e-mails (defaults to the first CLIENT_ORIGIN).
  APP_URL: z.string().optional().default(''),
  // Development only: seeded members act on their own (respect, comment, post, predict) so the
  // real-time features can be seen. Ignored in production.
  DEMO_LIVE_ACTIVITY: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  DEMO_LIVE_INTERVAL_MS: z.coerce.number().int().min(2000).default(9000),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
  clientOrigins: parsed.data.CLIENT_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
};
