import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { db } from '@/server/prisma';
import { tokenHash } from './crypto';
import { AppError } from '@/server/errors';

export const sessionCookie = 'prayer_session';
export const sessionSeconds = 30 * 24 * 60 * 60;
export const sessionOptions = {
  httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/',
};

export function newSession() {
  const token = randomBytes(32).toString('base64url');
  return { token, data: { tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + sessionSeconds * 1000) } };
}

export async function currentProfile() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  const session = await db().session.findUnique({
    where: { tokenHash: tokenHash(token), expiresAt: { gt: new Date() } },
    select: { profile: { select: { id: true, name: true, baptismName: true } } },
  });
  return session?.profile ?? null;
}

export async function requireProfile() {
  const profile = await currentProfile();
  if (!profile) throw new AppError(401, '로그인이 필요합니다.');
  return profile;
}
