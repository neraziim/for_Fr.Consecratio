'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { maxCount, prayers, prayerTypes, type PrayerType } from '@/constants/prayers';
import { RestrictionNotice } from './restriction-notice';
import { send, type GroupOption } from './api';

const empty = Object.fromEntries(prayerTypes.map((type) => [type, '0'])) as Record<PrayerType, string>;

export function OfferingForm({ groups, selected }: { groups: GroupOption[]; selected: number[] }) {
  const router = useRouter();
  const eligible = groups.filter(({ id }) => selected.includes(id));
  const [group, setGroup] = useState(eligible.length === 1 ? String(eligible[0].id) : eligible.length ? '' : 'personal');
  const [blocked, setBlocked] = useState<string | null>(null);
  const [pendingGroup, setPendingGroup] = useState<string | null>(null);
  const [counts, setCounts] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const retry = useRef<{ key: string; id: string } | null>(null);
  const hasCounts = prayerTypes.some((type) => Number(counts[type]) > 0);
  const groupName = group === 'personal' ? '개인 봉헌' : groups.find(({ id }) => String(id) === group)?.name;

  function update(type: PrayerType, value: string) {
    if (!/^\d{0,5}$/.test(value)) return;
    setCounts((current) => ({ ...current, [type]: value }));
    setSuccess(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!group || !hasCounts || busy || blocked || pendingGroup !== null) return;
    const payload = {
      groupId: group === 'personal' ? null : Number(group),
      prayers: prayerTypes.map((prayerType) => ({ prayerType, count: Number(counts[prayerType]) })),
    };
    const key = JSON.stringify(payload);
    setBusy(true);
    setError('');
    setSuccess(false);
    try {
      if (retry.current?.key !== key) retry.current = { key, id: crypto.randomUUID() };
      await send('/api/offerings', 'POST', { ...payload, submissionId: retry.current.id });
      retry.current = null;
      setCounts(empty);
      setSuccess(true);
      router.refresh();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <form className="card" onSubmit={submit} aria-busy={busy}>
    <label className="field">어느 이름으로 봉헌하시겠어요?
      <select value={group} required disabled={busy || pendingGroup !== null}
        onChange={(event) => {
          const value = event.target.value;
          const option = groups.find(({ id }) => String(id) === value);
          if (option?.isRestricted && !selected.includes(option.id)) {
            setBlocked(option.name);
            return;
          }
          setBlocked(null);
          setSuccess(false);
          if (hasCounts && group) setPendingGroup(value);
          else setGroup(value);
        }}>
        <option value="" disabled>봉헌 단체를 선택하세요</option>
        {groups.map(({ id, name, isRestricted }) => <option key={id} value={id}>
          {isRestricted ? `🔒 ${name}${selected.includes(id) ? '' : ' ()'}` : name}
        </option>)}
        <option value="personal">개인 봉헌</option>
      </select>
    </label>
    {blocked && <RestrictionNotice name={blocked} onDismiss={() => setBlocked(null)} />}
    {pendingGroup !== null && <div className="feedback">
      <p>단체를 변경하면 입력한 기도 수를 초기화합니다.</p>
      <div className="actions">
        <button type="button" onClick={() => {
          setCounts(empty); setGroup(pendingGroup); setPendingGroup(null); setError('');
        }}>초기화하고 변경</button>
        <button type="button" onClick={() => setPendingGroup(null)}>계속 입력</button>
      </div>
    </div>}
    <fieldset disabled={busy || blocked !== null || pendingGroup !== null}>
      <legend>기도 수 입력</legend>
      {prayerTypes.map((type) => {
        const { label, unit, step } = prayers[type];
        const adjust = (amount: number) => update(type, String(Math.min(maxCount, Math.max(0, Number(counts[type]) + amount))));
        return <div className="prayer" key={type}>
          <label htmlFor={type}>{label} ({unit})</label>
          <div className="counts">
            <button type="button" aria-label={`${label} 1${unit} 빼기`} onClick={() => adjust(-1)}>−</button>
            <input id={type} inputMode="numeric" value={counts[type]} maxLength={5} onChange={(event) => update(type, event.target.value)} />
            <button type="button" aria-label={`${label} 1${unit} 더하기`} onClick={() => adjust(1)}>+</button>
            <button type="button" aria-label={`${label} ${step}${unit} 더하기`} onClick={() => adjust(step)}>+{step}{unit}</button>
          </div>
        </div>;
      })}
      <div className="submit">
        <p>봉헌 대상 <strong>{groupName ?? '선택 필요'}</strong></p>
        <button type="submit" className="primary" disabled={!group || !hasCounts}>{busy ? '저장 중…' : '기도 봉헌하기'}</button>
      </div>
    </fieldset>
    {error && <p className="feedback" role="alert">{error}</p>}
    {success && <p className="feedback" role="status">기도를 봉헌했습니다. 함께 기도해 주셔서 감사합니다.</p>}
  </form>;
}
