import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { db } from '@/server/prisma';
import { AppError } from '@/server/errors';

export function sourceKey(request: Request) {
  if (process.env.VERCEL !== '1') return 'shared';
  const address = request.headers.get('x-vercel-forwarded-for')?.trim() ?? '';
  return isIP(address) ? address : 'shared';
}

export async function reserve(bucket: string, identifiers: string[], limit: number) {
  const secret = process.env.AUTH_THROTTLE_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('Missing throttle secret');
  const key = createHmac('sha256', secret).update(JSON.stringify([bucket, ...identifiers])).digest('hex');
  // The conditional upsert reserves a slot before password verification, even under concurrent requests.
  const rows = await db().$queryRaw<{ expiresAt: Date }[]>`
    INSERT INTO "LoginThrottle" ("key", "attempts", "expiresAt")
    VALUES (${key}, 1, CURRENT_TIMESTAMP + INTERVAL '15 minutes')
    ON CONFLICT ("key") DO UPDATE SET
      "attempts" = CASE WHEN "LoginThrottle"."expiresAt" <= CURRENT_TIMESTAMP
        THEN 1 ELSE "LoginThrottle"."attempts" + 1 END,
      "expiresAt" = CASE WHEN "LoginThrottle"."expiresAt" <= CURRENT_TIMESTAMP
        THEN EXCLUDED."expiresAt" ELSE "LoginThrottle"."expiresAt" END
    WHERE "LoginThrottle"."expiresAt" <= CURRENT_TIMESTAMP OR "LoginThrottle"."attempts" < ${limit}
    RETURNING "expiresAt"`;
  if (!rows.length) throw new AppError(429, '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.');
  return { key, expiresAt: rows[0].expiresAt };
}

export async function release(reservation: Awaited<ReturnType<typeof reserve>>) {
  await db().loginThrottle.updateMany({
    where: { ...reservation, attempts: { gt: 0 } }, data: { attempts: { decrement: 1 } },
  });
}

export async function reserveLoginAttempt(identity: { name: string; baptismName: string }, source: string) {
  await reserve('login-source', [source], 40);
  return reserve('login-account', [identity.name, identity.baptismName], 5);
}
