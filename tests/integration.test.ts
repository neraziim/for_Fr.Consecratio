import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { Client } from 'pg';
import { prayerTypes } from '../src/constants/prayers';

test('offering and authentication HTTP lifecycle on an isolated local database', async () => {
  const connectionString = process.env.TEST_DATABASE_URL;
  const origin = process.env.TEST_APP_ORIGIN;
  const slug = process.env.TEST_CAMPAIGN_SLUG;
  assert.ok(connectionString && origin && slug?.startsWith('test-'), 'Set isolated TEST_* variables');
  const local = (value: string) => ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(value).hostname);
  assert.ok(local(connectionString) && local(origin) && new URL(connectionString).pathname.startsWith('/test_'),
    'The suite only accepts a local test_ database and loopback app');
  const pg = new Client({ connectionString });
  await pg.connect();
  try {
    const { rows: [campaign] } = await pg.query('SELECT id FROM "Campaign" WHERE slug = $1', [slug]);
    assert.ok(campaign);
    const { rows: groups } = await pg.query<{ id: number }>(
      'SELECT "groupId" AS id FROM "CampaignGroup" WHERE "campaignId" = $1 ORDER BY "groupId" LIMIT 3', [campaign.id]);
    assert.equal(groups.length, 3);
    const [a, b, inactive] = groups.map(({ id }) => id);
    await pg.query('UPDATE "Group" SET "isActive" = false WHERE id = $1', [inactive]);
    const { rows: [restricted] } = await pg.query<{ id: number }>(
      'INSERT INTO "Group"(name,"sortOrder","isRestricted") VALUES ($1,100,true) RETURNING id', [randomUUID()]);
    await pg.query('INSERT INTO "CampaignGroup" VALUES ($1,$2)', [campaign.id, restricted.id]);
    const name = `테스트 ${randomUUID().slice(0, 8)}`;
    const creds = { name, baptismName: '검증', pin: '012345' };
    const api = (path: string, method = 'GET', body?: unknown, cookie?: string, from = origin) =>
      fetch(`${origin}/api/${path}`, {
        method, headers: { Origin: from, ...(cookie ? { Cookie: cookie } : {}),
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    const cookieFrom = (response: Response) => {
      const cookie = response.headers.get('set-cookie');
      assert.ok(cookie?.includes('HttpOnly') && cookie.includes('SameSite=lax'));
      return cookie!.split(';')[0];
    };
    for (const path of ['me', 'me/groups', 'offerings']) assert.equal((await api(path)).status, 401);
    assert.equal((await api('auth/register', 'POST', {}, undefined, 'https://example.invalid')).status, 403);
    const signup = { ...creds, confirmPin: creds.pin, groupIds: [a, b] };
    assert.equal((await api('auth/register', 'POST', { ...signup, groupIds: [a, restricted.id] })).status, 422);
    const joined = await api('auth/register', 'POST', signup);
    assert.equal(joined.status, 201);
    let cookie = cookieFrom(joined);
    const duplicate = await api('auth/register', 'POST', signup);
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.headers.get('set-cookie'), null);
    const { rows: [profile] } = await pg.query(
      'SELECT id, "passwordHash" FROM "Profile" WHERE name = $1', [name]);
    assert.ok(profile && !profile.passwordHash.includes(':012345'));
    assert.equal((await api('me/groups', 'PUT', { groupIds: [a, b, restricted.id] }, cookie)).status, 422);
    const original = {
      submissionId: randomUUID(), groupId: a,
      prayers: prayerTypes.map((prayerType) => ({ prayerType, count: 1 })),
    };
    assert.equal((await api('offerings', 'POST', { ...original, profileId: randomUUID() }, cookie)).status, 422);
    for (const count of [0, -1, 1.5, '2', 100000]) {
      const input = { ...original, prayers: [{ prayerType: prayerTypes[0], count }] };
      assert.equal((await api('offerings', 'POST', input, cookie)).status, 422);
    }
    const simultaneous = await Promise.all(Array.from({ length: 4 }, () => api('offerings', 'POST', original, cookie)));
    assert.deepEqual(simultaneous.map(({ status }) => status).sort(), [200, 200, 200, 201]);
    const changed = { ...original, prayers: original.prayers.map((prayer) => ({ ...prayer, count: 2 })) };
    assert.equal((await api('offerings', 'POST', changed, cookie)).status, 409);
    for (const groupId of [b, null]) {
      assert.equal((await api('offerings', 'POST', { ...original, groupId, submissionId: randomUUID() }, cookie)).status, 201);
    }
    const otherCampaign = randomUUID();
    await pg.query('INSERT INTO "Campaign"(id,slug,title,"priestName","updatedAt") VALUES($1,$2,$2,$2,NOW())',
      [otherCampaign, `test-other-${otherCampaign}`]);
    const { rows: [otherGroup] } = await pg.query(
      'INSERT INTO "Group"(name,"sortOrder") VALUES($1,100) RETURNING id', [otherCampaign]);
    await pg.query('INSERT INTO "CampaignGroup" VALUES ($1,$2)', [otherCampaign, otherGroup.id]);
    await pg.query('INSERT INTO "ProfileGroup" ("profileId","groupId") VALUES ($1,$2)', [profile.id, otherGroup.id]);
    await pg.query(
      'INSERT INTO "Offering"(id,"profileId","campaignId","groupId","prayerType",count,"submissionId") VALUES($1,$2,$3,$4,$5,999,$6)',
      [randomUUID(), profile.id, otherCampaign, otherGroup.id, prayerTypes[0], randomUUID()]);
    for (const groupId of [inactive, otherGroup.id, 2147483647]) {
      assert.equal((await api('offerings', 'POST', { ...original, groupId, submissionId: randomUUID() }, cookie)).status, 422);
    }
    assert.equal((await api('me/groups', 'PUT', { groupIds: [b] }, cookie)).status, 200);
    assert.equal((await api('offerings', 'POST', { ...original, submissionId: randomUUID() }, cookie)).status, 422);
    assert.equal((await api('offerings', 'POST', original, cookie)).status, 200);
    const stats = await (await api('stats/groups')).json();
    assert.equal(stats.people, '1');
    assert.equal(stats.totals[prayerTypes[0]], '3');
    for (const id of [a, b, null]) assert.equal(stats.groups.find((group: { id: number | null }) => group.id === id).totals[prayerTypes[0]], '1');
    assert.equal(JSON.stringify(stats).includes(name), false);
    assert.equal(JSON.stringify(stats).includes(profile.id), false);
    assert.ok(stats.groups.some((group: { id: number }) => group.id === inactive));
    const own = await (await api('offerings', 'GET', undefined, cookie)).json();
    assert.equal(own.recent.length, 15);
    assert.equal(stats.groups.find((group: { id: number }) => group.id === a).people, '1');
    assert.equal(stats.groups.find((group: { id: number }) => group.id === restricted.id).people, '0');
    const restrictedOffering = { ...original, groupId: restricted.id, submissionId: randomUUID() };
    assert.equal((await api('offerings', 'POST', restrictedOffering, cookie)).status, 422);
    await pg.query('INSERT INTO "ProfileGroup" ("profileId","groupId") VALUES ($1,$2)', [profile.id, restricted.id]);
    assert.equal((await api('me/groups', 'PUT', { groupIds: [b] }, cookie)).status, 200);
    const { selected } = await (await api('me/groups', 'GET', undefined, cookie)).json();
    assert.ok(selected.includes(restricted.id));
    assert.equal((await api('offerings', 'POST', restrictedOffering, cookie)).status, 201);
    for (const condition of ['"isActive" = false', '"isActive" = true, "startsAt" = NOW() + INTERVAL \'1 day\'',
      '"startsAt" = NULL, "endsAt" = NOW() - INTERVAL \'1 day\'']) {
      await pg.query(`UPDATE "Campaign" SET ${condition} WHERE id = $1`, [campaign.id]);
      assert.equal((await api('offerings', 'POST', { ...original, groupId: null, submissionId: randomUUID() }, cookie)).status, 409);
    }
    assert.equal((await api('auth/logout', 'POST', undefined, cookie)).status, 200);
    assert.equal((await api('me', 'GET', undefined, cookie)).status, 401);
    cookie = cookieFrom(await api('auth/login', 'POST', creds));
    assert.equal((await api('me', 'GET', undefined, cookie)).status, 200);
    await pg.query('UPDATE "Session" SET "expiresAt" = NOW() - INTERVAL \'1 day\' WHERE "profileId" = $1', [profile.id]);
    assert.equal((await api('me', 'GET', undefined, cookie)).status, 401);
    const change = { currentPin: creds.pin, newPin: '000007', confirmPin: '000007' };
    assert.equal((await api('me/pin', 'PUT', change)).status, 401);
    cookie = cookieFrom(await api('auth/login', 'POST', creds));
    const secondCookie = cookieFrom(await api('auth/login', 'POST', creds));
    assert.equal((await api('me/pin', 'PUT', change, cookie, 'https://other.invalid')).status, 403);
    assert.equal((await api('me/pin', 'PUT', { ...change, confirmPin: '000008' }, cookie)).status, 422);
    assert.equal((await api('me/pin', 'PUT', { ...change, currentPin: '999999' }, cookie)).status, 401);
    const changedPin = await api('me/pin', 'PUT', change, cookie);
    assert.equal(changedPin.status, 200);
    assert.match(changedPin.headers.get('set-cookie') ?? '', /Max-Age=0/i);
    for (const revoked of [cookie, secondCookie]) {
      assert.equal((await api('me', 'GET', undefined, revoked)).status, 401);
    }
    assert.equal((await api('auth/login', 'POST', creds)).status, 401);
    const newCredentials = { ...creds, pin: change.newPin };
    cookie = cookieFrom(await api('auth/login', 'POST', newCredentials));
    const attempts = await Promise.all([
      api('me/pin', 'PUT', { ...change, currentPin: '999999' }, cookie),
      ...Array.from({ length: 3 }, () => api('auth/login', 'POST', { ...creds, pin: '999999' })),
    ]);
    assert.deepEqual(attempts.map(({ status }) => status).sort(), [401, 401, 401, 429]);
    assert.equal((await api('auth/login', 'POST', newCredentials)).status, 429);
  } finally {
    await pg.end();
  }
});
