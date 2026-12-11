import { db } from '@/server/prisma';
import { campaign, campaignGroups, lockCampaignGroups } from '@/server/repositories/campaign';
import { membershipChanges } from '@/server/validators/group-memberships';
import { transactionLock } from '@/server/repositories/offerings';

export async function groupOptions(profileId?: string) {
  const current = await campaign();
  const [groups, memberships] = await Promise.all([
    campaignGroups(current.id),
    profileId ? db().profileGroup.findMany({ where: { profileId }, select: { groupId: true } }) : [],
  ]);
  return { groups, selected: memberships.map(({ groupId }) => groupId).filter((id) => groups.some((group) => group.id === id)) };
}

export async function changeGroups(profileId: string, groupIds: number[]) {
  await db().$transaction(async (tx) => {
    await transactionLock(tx, profileId);
    const current = await campaign(tx);
    const existing = (await tx.profileGroup.findMany({ where: { profileId }, select: { groupId: true } }))
      .map(({ groupId }) => groupId);
    const options = await lockCampaignGroups(tx, current.id, [...new Set([...groupIds, ...existing])]);
    const { additions, removals } = membershipChanges(options, groupIds, existing);
    if (removals.length) await tx.profileGroup.deleteMany({ where: { profileId, groupId: { in: removals } } });
    if (additions.length) await tx.profileGroup.createMany({ data: additions.map((groupId) => ({ profileId, groupId })) });
  });
}
