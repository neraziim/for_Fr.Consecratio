import 'dotenv/config';
import { youthCommittee } from '../src/constants/group-restrictions';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const groupNames = [
  youthCommittee, '초등부 교사회', '초등부 부모회', '초등부 주일학교 어린이',
  '중고등부 교사회', '중고등부 부모회', '중고등부 주일학교 어린이',
  '청년회', '룩스메아', '타 위원회 단체',
];

async function seed() {
  const connectionString = process.env.DIRECT_URL;
  const slug = process.env.CAMPAIGN_SLUG?.trim();
  const title = process.env.CAMPAIGN_TITLE?.trim();
  const priestName = process.env.PRIEST_NAME?.trim();
  if (!connectionString || !slug || !title || !priestName) {
    console.error('DIRECT_URL, CAMPAIGN_SLUG, CAMPAIGN_TITLE, PRIEST_NAME을 모두 설정하세요.');
    process.exitCode = 1;
    return;
  }
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    await client.$transaction(async (tx) => {
      const campaign = await tx.campaign.upsert({
        where: { slug },
        update: {},
        create: {
          slug, title, priestName,
          priestBaptismName: process.env.PRIEST_BAPTISM_NAME?.trim() || null,
          description: process.env.CAMPAIGN_DESCRIPTION?.trim() || null,
        },
      });
      for (const [sortOrder, name] of groupNames.entries()) {
        const isRestricted = name === youthCommittee;
        const group = await tx.group.upsert({
          where: { name },
          update: isRestricted ? { isRestricted } : {},
          create: { name, sortOrder, isRestricted },
        });
        const key = { campaignId: campaign.id, groupId: group.id };
        await tx.campaignGroup.upsert({ where: { campaignId_groupId: key }, create: key, update: {} });
      }
    });
    console.log('캠페인 및 단체 설정을 확인했습니다.');
  } finally {
    await client.$disconnect();
  }
}

seed().catch(() => {
  console.error('Seed에 실패했습니다. DB 연결 및 migration 적용 여부를 확인하세요.');
  process.exitCode = 1;
});
