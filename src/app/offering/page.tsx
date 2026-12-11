import { redirect } from 'next/navigation';
import { OfferingForm } from '@/components/offering-form';
import { Totals } from '@/components/totals';
import { formatDate } from '@/constants/prayers';
import { currentProfile } from '@/server/auth/session';
import { campaign } from '@/server/repositories/campaign';
import { groupOptions } from '@/server/services/groups';
import { statistics } from '@/server/services/stats';
import { isOpen } from '@/server/services/availability';

export const dynamic = 'force-dynamic';
export const metadata = { title: '기도 봉헌하기' };

export default async function Offering() {
  const profile = await currentProfile();
  if (!profile) redirect('/login');
  const [current, { groups, selected }, stats] = await Promise.all([campaign(), groupOptions(profile.id), statistics()]);
  return <>
    <h1>기도 봉헌하기</h1>
    <p>{profile.name}님, 봉헌할 기도 수를 입력해 주세요.</p>
    {current.startsAt && <p>시작 {formatDate(current.startsAt)} (한국 시간)</p>}
    {current.endsAt && <p>종료 {formatDate(current.endsAt)} (한국 시간)</p>}
    {isOpen(current)
      ? <OfferingForm groups={groups.filter(({ id, isActive, isRestricted }) => isActive && (isRestricted || selected.includes(id)))} selected={selected} />
      : <p className="feedback">현재 봉헌을 받는 기간이 아닙니다.</p>}
    <section className="card"><h2>함께 봉헌한 기도</h2><Totals totals={stats.totals} /></section>
  </>;
}
