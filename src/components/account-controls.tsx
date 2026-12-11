'use client';

import { useState, type FormEvent } from 'react';
import { GroupFields } from './group-fields';
import { send, type GroupOption } from './api';

export function AccountControls({ groups, initial }: { groups: GroupOption[]; initial: number[] }) {
  const [selected, setSelected] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);

  async function update(event: FormEvent<HTMLFormElement>, logout = false) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      if (logout) {
        await send('/api/auth/logout', 'POST');
        window.location.replace('/');
        return;
      }
      await send('/api/me/groups', 'PUT', { groupIds: selected });
      setFeedback({ text: '소속 단체를 저장했습니다.', error: false });
    } catch (error) {
      setFeedback({ text: (error as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  }

  return <section className="card">
    <h2>소속 관리</h2>
    <p className="muted">단체를 변경해도 이전 봉헌 내역은 보존됩니다.</p>
    <form onSubmit={update}>
      <fieldset disabled={busy}>
        <GroupFields groups={groups} selected={selected} onChange={setSelected} />
        <button type="submit" className="primary">소속 저장</button>
      </fieldset>
    </form>
    <form onSubmit={(event) => update(event, true)}>
      <button type="submit" disabled={busy}>로그아웃</button>
    </form>
    {feedback && <p className="feedback" role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
  </section>;
}
