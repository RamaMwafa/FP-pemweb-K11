import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  // No domain models are defined yet. Populate initial seed records here once
  // the Campus Canteen Online Ordering schema is added to prisma/schema.prisma.
  console.log('Seed skipped: no domain models defined yet.');
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
