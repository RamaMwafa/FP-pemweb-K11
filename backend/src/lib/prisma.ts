import { PrismaClient } from '@prisma/client';
import '../config/env';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

/**
 * Reuse a single PrismaClient instance across hot reloads in development
 * to prevent exhausting Neon / PostgreSQL connection limits.
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
