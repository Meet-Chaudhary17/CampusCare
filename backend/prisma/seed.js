import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedReferenceData } from './reference-data.js';

const db = new PrismaClient();
try {
  await db.$transaction(seedReferenceData,{timeout:30000});
} catch (error) {
  console.error('Could not initialize reference data.',error.code || error.name);
  process.exitCode=1;
} finally {
  await db.$disconnect();
}
