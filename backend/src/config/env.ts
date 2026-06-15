import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.string().default('info'),

  DATABASE_URL: z.string().url(),

  ERGAST_BASE_URL: z.string().url().default('https://api.jolpi.ca/ergast/f1'),
  OPENF1_BASE_URL: z.string().url().default('https://api.openf1.org/v1'),
  OPENWEATHER_BASE_URL: z.string().url().default('https://api.openweathermap.org/data/2.5'),
  OPENWEATHER_API_KEY: z.string().optional(),

  CACHE_TTL_SCHEDULE: z.coerce.number().default(3600),
  CACHE_TTL_STANDINGS: z.coerce.number().default(300),
  CACHE_TTL_RESULTS: z.coerce.number().default(60),
  CACHE_TTL_WEATHER: z.coerce.number().default(900),

  POLL_LIVE_CRON: z.string().default('*/30 * * * * *'),
  POLL_STANDINGS_CRON: z.string().default('*/5 * * * *'),

  JWT_SECRET: z.string().default('f1-argentina-dev-secret-change-in-prod'),
  EXPO_ACCESS_TOKEN: z.string().optional(),
});

export const env = schema.parse(process.env);
export type Env = typeof env;

export const ARGENTINA_TZ = 'America/Argentina/Buenos_Aires';
