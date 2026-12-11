import type { z } from 'zod';
import { db } from '@/server/prisma';
import { Prisma } from '@/generated/prisma/client';
import { AppError } from '@/server/errors';
import { campaign, lockCampaignGroups } from '@/server/repositories/campaign';
import { membershipChanges } from '@/server/validators/group-memberships';
import type { credentials, pinChange, registration } from '@/server/validators/input';
import { checkPin, hashPin } from '@/server/auth/crypto';
import { newSession } from '@/server/auth/session';
import { release, reserve, reserveLoginAttempt } from '@/server/auth/throttle';

export async function register(input: z.infer<typeof registration>, source: string) {
  await reserve('register', [source], 10);
  const passwordHash = await hashPin(input.pin);
  const { token, data } = newSession();
  try {
    await db().$transaction(async (tx) => {
      const current = await campaign(tx);
      const options = await lockCampaignGroups(tx, current.id, input.groupIds);
      const { additions } = membershipChanges(options, input.groupIds);
      await tx.profile.create({
        data: {
          name: input.name, baptismName: input.baptismName, passwordHash,
          groups: { create: additions.map((groupId) => ({ groupId })) },
          sessions: { create: data },
        },
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, '등록할 수 없습니다. 입력을 확인하거나 운영자에게 문의해 주세요.');
    }
    throw error;
  }
  return token;
}

export async function login(input: z.infer<typeof credentials>, source: string) {
  const slot = await reserveLoginAttempt(input, source);
  const profile = await db().profile.findUnique({
    where: { name_baptismName: { name: input.name, baptismName: input.baptismName } },
    select: { id: true, passwordHash: true },
  });
  if (!await checkPin(input.pin, profile?.passwordHash) || !profile) {
    throw new AppError(401, '이름, 세례명 또는 PIN을 확인해 주세요.');
  }
  await release(slot);
  const { token, data } = newSession();
  await db().$transaction(async (tx) => {
    // Serialize session issuance with PIN changes without holding a lock during scrypt.
    const unchanged = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Profile"
      WHERE "id" = ${profile.id}::uuid AND "passwordHash" = ${profile.passwordHash} FOR SHARE`;
    if (!unchanged.length) throw new AppError(401, '이름, 세례명 또는 PIN을 확인해 주세요.');
    await tx.session.create({ data: { ...data, profileId: profile.id } });
  });
  return token;
}

export async function changePin(
  identity: { id: string; name: string; baptismName: string },
  input: z.infer<typeof pinChange>,
  source: string,
) {
  const slot = await reserveLoginAttempt(identity, source);
  const profile = await db().profile.findUnique({
    where: { id: identity.id },
    select: { passwordHash: true },
  });
  if (!await checkPin(input.currentPin, profile?.passwordHash) || !profile) {
    throw new AppError(401, '현재 PIN을 확인해 주세요.');
  }
  await release(slot);
  if (input.currentPin === input.newPin) throw new AppError(422, '현재 PIN과 다른 새 PIN을 입력해 주세요.');
  const passwordHash = await hashPin(input.newPin);
  await db().$transaction(async (tx) => {
    const updated = await tx.profile.updateMany({
      where: { id: identity.id, passwordHash: profile.passwordHash },
      data: { passwordHash },
    });
    if (!updated.count) throw new AppError(409, 'PIN이 이미 변경되었습니다. 다시 로그인해 주세요.');
    await tx.session.deleteMany({ where: { profileId: identity.id } });
  });
}
