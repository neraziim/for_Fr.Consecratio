import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/login-form';
import { currentProfile } from '@/server/auth/session';
import { groupOptions } from '@/server/services/groups';

export const dynamic = 'force-dynamic';
export const metadata = { title: '로그인' };

export default async function Login({ searchParams }: { searchParams: Promise<{ pinChanged?: string }> }) {
  if (await currentProfile()) redirect('/offering');
  const { groups } = await groupOptions();
  const { pinChanged } = await searchParams;
  return <>
    <h1>기도에 함께하기</h1>
    {pinChanged === '1' && <p className="feedback" role="status">PIN을 변경했습니다. 새 PIN으로 다시 로그인해 주세요.</p>}
    <LoginForm groups={groups.filter(({ isActive }) => isActive)} />
  </>;
}
