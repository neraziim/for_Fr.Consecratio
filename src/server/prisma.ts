import 'server-only';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

const shared = globalThis as typeof globalThis & { offeringPrisma?: PrismaClient };

export function db(): PrismaClient {
  if (shared.offeringPrisma) return shared.offeringPrisma;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('Missing database configuration');
  shared.offeringPrisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: 3, connectionTimeoutMillis: 5000 }),
  });
  return shared.offeringPrisma;
}
