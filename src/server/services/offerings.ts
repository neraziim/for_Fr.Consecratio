import { db } from '@/server/prisma';
import { AppError } from '@/server/errors';
import { campaign } from '@/server/repositories/campaign';
import { isReplay, transactionLock } from '@/server/repositories/offerings';
import type { Submission } from '@/server/validators/input';
import { isOpen } from './availability';

export async function saveOffering(profileId: string, input: Submission) {
  return db().$transaction(async (tx) => {
    await transactionLock(tx, profileId);
    const current = await campaign(tx);
    if (await isReplay(tx, profileId, current.id, input)) return { replay: true };
    // Lock the configuration rows against concurrent edits while accepting this offering.
    const [window] = await tx.$queryRaw<{ isActive: boolean; startsAt: Date | null; endsAt: Date | null }[]>`
      SELECT "isActive", "startsAt", "endsAt" FROM "Campaign" WHERE "id" = ${current.id}::uuid FOR SHARE`;
    if (!window || !isOpen(window)) throw new AppError(409, '현재 봉헌을 받는 기간이 아닙니다.');
    if (input.groupId !== null) {
      const allowed = await tx.$queryRaw<{ id: number }[]>`
        SELECT g."id" FROM "Group" g
        JOIN "CampaignGroup" c ON c."groupId" = g."id"
        JOIN "ProfileGroup" p ON p."groupId" = g."id"
        WHERE g."id" = ${input.groupId} AND g."isActive"
          AND c."campaignId" = ${current.id}::uuid AND p."profileId" = ${profileId}::uuid
        FOR SHARE OF g, c, p`;
      if (!allowed.length) throw new AppError(422, '현재 이 단체로 봉헌할 수 없습니다.');
    }
    await tx.offering.createMany({ data: input.prayers.filter(({ count }) => count > 0).map((prayer) => ({
      ...prayer, profileId, campaignId: current.id, groupId: input.groupId, submissionId: input.submissionId,
    })) });
    return { replay: false };
  });
}
