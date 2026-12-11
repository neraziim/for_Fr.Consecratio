'use client';

import { useState, type FormEvent } from 'react';
import { send } from './api';

export function PinChangeForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const currentPin = data.get('currentPin');
    const newPin = data.get('newPin');
    const confirmPin = data.get('confirmPin');
    if (newPin !== confirmPin) {
      setError('새 PIN과 새 PIN 확인이 일치해야 합니다.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await send('/api/me/pin', 'PUT', { currentPin, newPin, confirmPin });
      window.location.replace('/login?pinChanged=1');
    } catch (error) {
      setError((error as Error).message);
      setBusy(false);
    }
  }

  return <section className="card">
    <details className="pin-change">
      <summary>PIN 변경</summary>
      <form onSubmit={submit} aria-busy={busy}>
        <p className="muted">새 PIN은 숫자 6자리입니다. 변경하면 모든 기기에서 다시 로그인해야 합니다.</p>
        <fieldset disabled={busy}>
          <label className="field">현재 PIN
            <input name="currentPin" type="password" inputMode="numeric" autoComplete="current-password"
              pattern="[0-9]{6}" maxLength={6} required />
          </label>
          <label className="field">새 PIN
            <input name="newPin" type="password" inputMode="numeric" autoComplete="new-password"
              pattern="[0-9]{6}" maxLength={6} required />
          </label>
          <label className="field">새 PIN 확인
            <input name="confirmPin" type="password" inputMode="numeric" autoComplete="new-password"
              pattern="[0-9]{6}" maxLength={6} required />
          </label>
          <button className="primary" type="submit">{busy ? '변경 중…' : 'PIN 변경하기'}</button>
        </fieldset>
        {error && <p className="feedback" role="alert">{error}</p>}
      </form>
    </details>
  </section>;
}
