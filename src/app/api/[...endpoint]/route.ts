import { NextRequest, NextResponse } from 'next/server';
import type { z } from 'zod';
import { AppError } from '@/server/errors';
import { sessionCookie, sessionOptions, sessionSeconds, requireProfile } from '@/server/auth/session';
import { tokenHash } from '@/server/auth/crypto';
import { sourceKey } from '@/server/auth/throttle';
import { db } from '@/server/prisma';
import { credentials, registration, memberships, pinChange, submission } from '@/server/validators/input';
import { changePin, login, register } from '@/server/services/accounts';
import { changeGroups, groupOptions } from '@/server/services/groups';
import { saveOffering } from '@/server/services/offerings';
import { statistics } from '@/server/services/stats';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'no-store' };
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });

async function read<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new AppError(415, 'JSON 형식으로 요청해 주세요.');
  }
  const stream = request.body?.getReader();
  const decoder = new TextDecoder();
  let payload: unknown;
  if (stream) {
    let size = 0;
    let value = '';
    while (true) {
      const chunk = await stream.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 8192) {
        await stream.cancel();
        throw new AppError(413, '입력 내용이 너무 큽니다.');
      }
      value += decoder.decode(chunk.value, { stream: true });
    }
    try {
      payload = JSON.parse(value + decoder.decode());
    } catch {
      throw new AppError(400, '입력 형식을 확인해 주세요.');
    }
  }
  const result = schema.safeParse(payload);
  if (!result.success) throw new AppError(422, '입력한 내용을 다시 확인해 주세요.');
  return result.data;
}

function verifyOrigin(request: NextRequest) {
  const origin = process.env.APP_ORIGIN?.trim() ||
    (process.env.NODE_ENV !== 'production' ? request.nextUrl.origin : undefined);
  if (!origin) throw new AppError(503, '사이트 설정을 확인하고 있습니다.');
  if (request.headers.get('origin') !== origin) throw new AppError(403, '허용되지 않은 요청입니다.');
}

async function route(request: NextRequest, context: { params: Promise<{ endpoint: string[] }> }) {
  const path = (await context.params).endpoint.join('/');
  try {
    if (request.method !== 'GET') verifyOrigin(request);
    switch (`${request.method} ${path}`) {
      case 'GET groups': {
        const { groups } = await groupOptions();
        return json(groups.filter(({ isActive }) => isActive));
      }
      case 'GET stats/groups': {
        const { totals, groups, people } = await statistics();
        return json({ totals, groups, people });
      }
      case 'POST auth/register':
      case 'POST auth/login': {
        const joining = path.endsWith('register');
        const source = sourceKey(request);
        const token = joining
          ? await register(await read(request, registration), source)
          : await login(await read(request, credentials), source);
        const response = json({ ok: true }, joining ? 201 : 200);
        response.cookies.set(sessionCookie, token, { ...sessionOptions, maxAge: sessionSeconds });
        return response;
      }
      case 'POST auth/logout': {
        const token = request.cookies.get(sessionCookie)?.value;
        if (token && /^[\w-]{43}$/.test(token)) await db().session.deleteMany({ where: { tokenHash: tokenHash(token) } });
        const response = json({ ok: true });
        response.cookies.set(sessionCookie, '', { ...sessionOptions, maxAge: 0 });
        return response;
      }
      case 'GET me': {
        const { name, baptismName } = await requireProfile();
        return json({ name, baptismName });
      }
      case 'PUT me/pin': {
        const profile = await requireProfile();
        await changePin(profile, await read(request, pinChange), sourceKey(request));
        const response = json({ ok: true });
        response.cookies.set(sessionCookie, '', { ...sessionOptions, maxAge: 0 });
        return response;
      }
      case 'GET me/groups':
        return json(await groupOptions((await requireProfile()).id));
      case 'PUT me/groups': {
        const { id } = await requireProfile();
        await changeGroups(id, (await read(request, memberships)).groupIds);
        return json({ ok: true });
      }
      case 'GET offerings':
        return json(await statistics((await requireProfile()).id));
      case 'POST offerings': {
        const { id } = await requireProfile();
        const result = await saveOffering(id, await read(request, submission));
        return json(result, result.replay ? 200 : 201);
      }
      default:
        return json({ error: '요청한 기능을 찾을 수 없습니다.' }, 404);
    }
  } catch (error) {
    if (error instanceof AppError) return json({ error: error.message }, error.status);
    console.error('API request failed');
    return json({ error: '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' }, 503);
  }
}

export { route as GET, route as POST, route as PUT };
