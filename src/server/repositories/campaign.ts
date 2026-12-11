import { db } from '@/server/prisma';
import { AppError } from '@/server/errors';
import { Prisma } from '@/generated/prisma/client';

export async function campaign(client: Prisma.TransactionClient = db()) {
  const slug = process.env.CAMPAIGN_SLUG;
  if (!slug) throw new Error('Missing campaign configuration');
  const result = await client.campaign.findUnique({ where: { slug } });
  if (!result) throw new AppError(503, '기도 공간을 준비하고 있습니다.');
  return result;
}

export async function campaignGroups(campaignId: string, activeOnly = false, client: Prisma.TransactionClient = db()) {
  return client.group.findMany({
    where: { campaigns: { some: { campaignId } }, ...(activeOnly ? { isActive: true } : {}) },
    select: { id: true, name: true, isActive: true, isRestricted: true, sortOrder: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
}

export async function lockCampaignGroups(client: Prisma.TransactionClient, campaignId: string, groupIds: number[]) {
  if (!groupIds.length) return [];
  return client.$queryRaw<{ id: number; name: string; isActive: boolean; isRestricted: boolean }[]>`
    SELECT g."id", g."name", g."isActive", g."isRestricted"
    FROM "Group" g JOIN "CampaignGroup" c ON c."groupId" = g."id"
    WHERE c."campaignId" = ${campaignId}::uuid AND g."id" IN (${Prisma.join(groupIds)})
    ORDER BY g."id" FOR SHARE OF g, c`;
}
