import { db } from '@/server/prisma';
import { campaign, campaignGroups } from '@/server/repositories/campaign';
import type { PrayerType } from '@/constants/prayers';

type Totals = Partial<Record<PrayerType, string>>;
type Bucket = { id: number | null; name: string; totals: Totals; people: string };

export async function statistics(profileId?: string) {
  const current = await campaign();
  const campaignId = current.id;
  const filter = { campaignId, ...(profileId ? { profileId } : {}) };
  const [configured, rows, people] = await db().$transaction(async (tx) => Promise.all([
    campaignGroups(campaignId, false, tx),
    tx.$queryRaw<{ groupId: number | null; name: string | null; sortOrder: number | null; prayerType: PrayerType; total: bigint }[]>`
      SELECT o."groupId", g."name", g."sortOrder", o."prayerType"::text AS "prayerType", SUM(o."count") AS "total"
      FROM "Offering" o LEFT JOIN "Group" g ON g."id" = o."groupId"
      WHERE o."campaignId" = ${campaignId}::uuid AND (${profileId ?? null}::uuid IS NULL OR o."profileId" = ${profileId ?? null}::uuid)
      GROUP BY o."groupId", g."name", g."sortOrder", o."prayerType"`,
    profileId ? [] : tx.$queryRaw<{ groupId: number | null; overall: boolean; count: bigint }[]>`
      SELECT "groupId", GROUPING("groupId") = 1 AS "overall", COUNT(DISTINCT "profileId") AS "count"
      FROM "Offering" WHERE "campaignId" = ${campaignId}::uuid
      GROUP BY GROUPING SETS (("groupId"), ())`,
  ]), { isolationLevel: 'RepeatableRead' });
  const participation = new Map(people.filter(({ overall }) => !overall).map(({ groupId, count }) => [groupId, String(count)]));
  const groups = new Map<number | null, Bucket & { order: number }>([
    [null, { id: null, name: '개인 봉헌', totals: {}, people: participation.get(null) ?? '0', order: Infinity }],
  ]);
  if (!profileId) {
    for (const group of configured) groups.set(group.id, { id: group.id, name: group.name, totals: {}, people: participation.get(group.id) ?? '0', order: group.sortOrder });
  }
  const totals: Totals = {};
  for (const row of rows) {
    const group = groups.get(row.groupId) ?? {
      id: row.groupId, name: row.name ?? '개인 봉헌', totals: {}, people: participation.get(row.groupId) ?? '0', order: row.sortOrder ?? Infinity,
    };
    group.totals[row.prayerType] = String(row.total);
    groups.set(row.groupId, group);
    totals[row.prayerType] = String(BigInt(totals[row.prayerType] ?? 0) + row.total);
  }
  const recent = profileId ? await db().offering.findMany({
    where: filter, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 25,
    select: { id: true, count: true, prayerType: true, createdAt: true, group: { select: { name: true } } },
  }) : [];
  return {
    totals,
    groups: [...groups.values()].sort((a, b) => a.order - b.order || (a.id ?? 0) - (b.id ?? 0))
      .map(({ id, name, totals, people }) => ({ id, name, totals, ...(!profileId ? { people } : {}) })),
    people: String(people.find(({ overall }) => overall)?.count ?? 0),
    recent,
  };
}
