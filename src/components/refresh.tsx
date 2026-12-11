'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

export function Refresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <button type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())}>
    {pending ? '새로고침 중…' : '현황 새로고침'}
  </button>;
}
