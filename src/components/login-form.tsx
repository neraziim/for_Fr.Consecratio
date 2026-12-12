'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { GroupFields } from './group-fields';
import { send, type GroupOption } from './api';

export function LoginForm({ groups }: { groups: GroupOption[] }) {
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const input = {
      name: data.get('name'),
      baptismName: data.get('baptismName'),
      pin: data.get('pin'),
    };
    if (joining && input.pin !== data.get('confirmPin')) {
      setError('PIN과 PIN 확인이 일치해야 합니다.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await send(
        joining ? '/api/auth/register' : '/api/auth/login',
        'POST',
        joining ?
          { ...input, confirmPin: data.get('confirmPin'), groupIds: selected }
        : input,
      );
      router.replace('/offering');
      router.refresh();
    } catch (error) {
      setError((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="actions" aria-label="계정 메뉴">
        <button
          type="button"
          aria-pressed={!joining}
          className={!joining ? 'primary' : ''}
          disabled={busy}
          onClick={() => {
            setJoining(false);
            setError('');
          }}
        >
          로그인
        </button>
        <button
          type="button"
          aria-pressed={joining}
          className={joining ? 'primary' : ''}
          disabled={busy}
          onClick={() => {
            setJoining(true);
            setError('');
          }}
        >
          처음 등록
        </button>
      </div>
      <form key={joining ? 'register' : 'login'} onSubmit={submit}>
        <fieldset disabled={busy}>
          <legend>{joining ? '봉헌 계정 등록' : '봉헌 계정 로그인'}</legend>
          <label className="field">
            이름
            <input name="name" required maxLength={40} autoComplete="name" />
          </label>
          <label className="field">
            세례명
            <input
              name="baptismName"
              required
              maxLength={40}
              autoComplete="off"
            />
          </label>
          <label className="field">
            PIN 6자리
            <input
              name="pin"
              type="password"
              inputMode="numeric"
              required
              pattern="[0-9]{6}"
              maxLength={6}
              autoComplete={joining ? 'new-password' : 'current-password'}
            />
          </label>
          {joining && (
            <>
              <label className="field">
                PIN 확인
                <input
                  name="confirmPin"
                  type="password"
                  inputMode="numeric"
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="new-password"
                />
              </label>
              <GroupFields
                groups={groups}
                selected={selected}
                onChange={setSelected}
              />
            </>
          )}
          <button className="primary" type="submit">
            {busy ?
              '처리 중…'
            : joining ?
              '등록하고 봉헌하기'
            : '로그인'}
          </button>
        </fieldset>
        {error && (
          <p className="feedback" role="alert">
            {error}
          </p>
        )}
      </form>
      <p className="muted">
        같은 이름과 세례명이 이미 있거나 PIN을 잊으셨다면 {' '}
        <a href="https://open.kakao.com/me/neraziim">여기</a>로
        문의해 주세요.
      </p>
    </section>
  );
}
