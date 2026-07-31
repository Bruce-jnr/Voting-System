import 'dotenv/config';
import { z } from 'zod';
import path from 'node:path';

const schema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string(),
  DB_NAME: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  ARKSEL_APIKEY: z.string().optional().default(''),
  ARKSEL_SENDER_ID: z.string().optional().default('COLLEGE'),
  ARKESEL_BASE_URL: z
    .string()
    .url()
    .default('https://sms.arkesel.com/api/v2/sms/send'),
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_FILE_SIZE: z.preprocess((value) => {
    if (typeof value === 'string') {
      const match = value.trim().match(/^(\d+(?:\.\d+)?)\s*(KB|MB|GB)?$/i);
      if (match) {
        const units: Record<string, number> = {
          KB: 1024,
          MB: 1024 ** 2,
          GB: 1024 ** 3,
        };
        return Number(match[1]) * (units[match[2]?.toUpperCase()] ?? 1);
      }
    }
    return value;
  }, z.coerce.number().positive().default(2097152)),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  COOKIE_NAME: z.string().default('election_session'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const missing = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
  throw new Error(`Invalid environment configuration: ${missing}`);
}

export const config = {
  ...parsed.data,
  uploadDir: path.resolve(process.cwd(), parsed.data.UPLOAD_DIR),
  isProduction: parsed.data.NODE_ENV === 'production',
};
