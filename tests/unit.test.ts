import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { checkPin, hashPin } from '../src/server/auth/crypto';
import { isOpen } from '../src/server/services/availability';
import { pinChange, registration, submission } from '../src/server/validators/input';
import { membershipChanges } from '../src/server/validators/group-memberships';
import { prayerTypes } from '../src/constants/prayers';

test('PIN hashing preserves leading zeros and uses a per-PIN salt', async () => {
  const hash = await hashPin('012345');
  assert.notEqual(hash, await hashPin('012345'));
  assert.equal(await checkPin('012345', hash), true);
  assert.equal(await checkPin('123450', hash), false);
  assert.equal(await checkPin('012345'), false);
});

test('registration normalizes names and checks PIN confirmation and identity fields', () => {
  const input = { name: '  성  이름 ', baptismName: ' 세례명 ', pin: '012345', confirmPin: '012345', groupIds: [1, 2] };
  assert.equal(registration.parse(input).name, '성 이름');
  assert.equal(registration.safeParse({ ...input, confirmPin: '222222' }).success, false);
  assert.equal(registration.safeParse({ ...input, profileId: randomUUID() }).success, false);
});

test('offering validates count types, bounds, duplicates and server-owned identity', () => {
  const payload = {
    submissionId: randomUUID(), groupId: null,
    prayers: prayerTypes.map((prayerType) => ({ prayerType, count: 1 })),
  };
  assert.equal(submission.safeParse(payload).success, true);
  for (const count of [-1, 0, 1.5, '1', 100000]) {
    assert.equal(submission.safeParse({ ...payload, prayers: [{ prayerType: prayerTypes[0], count }] }).success, false);
  }
  assert.equal(submission.safeParse({ ...payload, prayers: [payload.prayers[0], payload.prayers[0]] }).success, false);
  for (const field of ['profileId', 'campaignId']) {
    assert.equal(submission.safeParse({ ...payload, [field]: randomUUID() }).success, false);
  }
});

test('campaign availability accepts a null window and respects activity and boundaries', () => {
  const now = new Date('2026-12-11T00:00:00Z');
  const base = { isActive: true, startsAt: null, endsAt: null };
  assert.equal(isOpen(base, now), true);
  assert.equal(isOpen({ ...base, isActive: false }, now), false);
  assert.equal(isOpen({ ...base, startsAt: new Date(now.getTime() + 1) }, now), false);
  assert.equal(isOpen({ ...base, endsAt: new Date(now.getTime() - 1) }, now), false);
  assert.equal(isOpen({ ...base, startsAt: now, endsAt: now }, now), true);
});

const availableGroups = [
  { id: 1, name: '청소년위원회', isActive: true, isRestricted: true },
  { id: 2, name: '청년회', isActive: true, isRestricted: false },
  { id: 3, name: '제한 단체', isActive: true, isRestricted: true },
  { id: 4, name: '비활성 단체', isActive: false, isRestricted: false },
];

test('registration and membership updates reject requested restricted group IDs', () => {
  assert.throws(() => membershipChanges(availableGroups, [2, 1]), {
    status: 422, message: '청소년위원회는 위원만 선택할 수 있습니다.',
  });
  assert.throws(() => membershipChanges(availableGroups, [3], [2]), {
    status: 422, message: '이 단체는 운영자가 등록한 소속 회원만 선택할 수 있습니다.',
  });
  for (const id of [4, 999]) {
    assert.throws(() => membershipChanges(availableGroups, [id], [2]), { status: 422 });
  }
});

test('membership replacements preserve omitted restricted and out-of-campaign memberships', () => {
  assert.deepEqual(membershipChanges(availableGroups, [], [1, 2, 999]), {
    additions: [], removals: [2],
  });
  assert.deepEqual(membershipChanges(availableGroups, [1, 2], [1]), {
    additions: [2], removals: [],
  });
});

test('PIN change accepts six-digit strings and rejects mismatches and identity overrides', () => {
  const input = { currentPin: '012345', newPin: '000007', confirmPin: '000007' };
  assert.deepEqual(pinChange.parse(input), input);
  for (const invalid of [
    { currentPin: 123456 },
    { currentPin: '12345' },
    { newPin: '1234567', confirmPin: '1234567' },
    { newPin: '12345a', confirmPin: '12345a' },
    { confirmPin: '000008' },
    { confirmPin: undefined },
    { profileId: randomUUID() },
  ]) {
    assert.equal(pinChange.safeParse({ ...input, ...invalid }).success, false);
  }
});
