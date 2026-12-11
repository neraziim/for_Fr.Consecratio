import type { Prisma } from '@/generated/prisma/client';
import type { Submission } from '@/server/validators/input';
import { AppError } from '@/server/errors';

export async function transactionLock(tx: Prisma.TransactionClient, profileId: string) {
  await tx.$queryRaw`SELECT "id" FROM "Profile" WHERE "id" = ${profileId}::uuid FOR UPDATE`;
}

export async function isReplay(tx: Prisma.TransactionClient, profileId: string, campaignId: string, input: Submission) {
  const rows = await tx.offering.findMany({ where: { profileId, campaignId, submissionId: input.submissionId } });
  if (!rows.length) return false;
  const positive = input.prayers.filter(({ count }) => count > 0);
  if (rows.length !== positive.length || !rows.every((row) =>
    row.groupId === input.groupId &&
    positive.some((prayer) => prayer.prayerType === row.prayerType && prayer.count === row.count))) {
    throw new AppError(409, '같은 제출 번호로 다른 봉헌을 저장할 수 없습니다.');
  }
  return true;
}
