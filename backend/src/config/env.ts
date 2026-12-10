import path from 'path';
import dotenv from 'dotenv';

// Load backend/.env reliably regardless of cwd, then fallback to cwd/.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

function parsePort(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function parseSaltRounds(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  if (Number.isNaN(parsed) || parsed < 10) {
    return fallback;
  }
  return parsed;
}

function parseCorsOrigins(value: string | undefined): string[] {
  const raw = value?.trim() || 'http://localhost:3000';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: parsePort(process.env.PORT, 4000),
  CORS_ORIGIN: parseCorsOrigins(process.env.CORS_ORIGIN),
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  BCRYPT_SALT_ROUNDS: parseSaltRounds(process.env.BCRYPT_SALT_ROUNDS, 12),
  JWT_SECRET: process.env.JWT_SECRET?.trim() ?? '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN?.trim() || '7d',
} as const;
