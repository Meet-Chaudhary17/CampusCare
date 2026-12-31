import dotenv from 'dotenv';
import { z } from 'zod';

if (process.env.NODE_ENV !== 'test') dotenv.config();

// Production trusts a single, exact browser origin, even if Render still has an old CLIENT_URL.
const productionOrigin = 'https://campus-care-hub.vercel.app';
const deployed = process.env.RENDER === 'true' || process.env.NODE_ENV === 'production';

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default(process.env.RENDER === 'true' ? 'production' : 'development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  DATABASE_URL: z.string().url().refine(value => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    if (!['postgres:', 'postgresql:'].includes(url.protocol)) return false;
    const needsTls = process.env.RENDER === 'true' || /(^|\.)neon\.tech\.?$/i.test(url.hostname);
    const modes = url.searchParams.getAll('sslmode');
    return !needsTls || (modes.length === 1 && modes[0] === 'require');
  }, 'Use a PostgreSQL connection with sslmode=require for Neon or Render.'),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*(s|m|h|d|w)$/i, 'Use a duration such as 24h.').default('24h'),
  OTP_EXPIRY_MINUTES: z.preprocess(
    (val) => (val === undefined || val === '' || val === null ? 10 : val),
    z.coerce.number().int().default(10).refine((value) => value === 10, 'OTP expiry must be 10 minutes')
  ),
  CLIENT_URL: z.preprocess(
    (val) => deployed ? productionOrigin : (val || 'http://localhost:5173'),
    z.string().url()
  ),
  BREVO_API_KEY: z.string().optional(),
  EMAIL_FROM: z.preprocess(value => value?.trim().match(/<([^>]+)>$/)?.[1] || value?.trim() || undefined, z.string().email().optional()),
});

const parsed = environmentSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const client = new URL(parsed.data.CLIENT_URL);
if (client.username || client.password || client.search || client.hash ||
    !['http:', 'https:'].includes(client.protocol) ||
    (deployed && client.protocol !== 'https:')) {
  throw new Error('Set CLIENT_URL to the frontend origin. Production requires HTTPS.');
}

export const env = Object.freeze(parsed.data);

