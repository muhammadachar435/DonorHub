import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables from .env file
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z
    .string({
      error: 'DATABASE_URL must be configured in .env (secrets must not be hardcoded)'
    })
    .url('DATABASE_URL must be a valid PostgreSQL connection URL'),
  SESSION_SECRET: z
    .string({
      error: 'SESSION_SECRET must be configured in .env (secrets must not be hardcoded)'
    })
    .min(16, 'SESSION_SECRET must be at least 16 characters'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  CORS_ALLOWED_ORIGINS: z.string().optional().default(''),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  TZ: z.string().default('Asia/Karachi')
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment variables:', JSON.stringify(parsedEnv.error.format(), null, 2));
  throw new Error('Environment validation failed');
}

export const env = parsedEnv.data;
