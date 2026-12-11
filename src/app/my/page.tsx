import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AccountControls } from '@/components/account-controls';
import { PinChangeForm } from '@/components/pin-change-form';
import { Totals } from '@/components/totals';
import { formatCount, formatDate, prayers } from '@/constants/prayers';
import { currentProfile } from '@/server/auth/session';
import { groupOptions } from '@/server/services/groups';
import { statistics } from '@/server/services/stats';

export const dynamic = 'force-dynamic';
export const metadata = { title: '나의 봉헌' };

export default async function My() {
  const profile = await currentProfile();
  if (!profile) redirect('/login');
  const [{ groups, selected }, stats] = await Promise.all([groupOptions(profile.id), statistics(profile.id)]);
  return <>
    <h1>나의 봉헌</h1>
    <p>{profile.name} {profile.baptismName}님</p>
    <p><Link className="button primary" href="/offering">기도 봉헌하기</Link></p>
    <section className="card"><h2>전체 기도</h2><Totals totals={stats.totals} /></section>
    <section className="card">
      <h2>단체별 기도</h2>
      {stats.groups.map((group) => <section key={group.id ?? 'personal'}>
        <h3>{group.name}</h3><Totals totals={group.totals} />
      </section>)}
    </section>
    <section className="card">
      <h2>최근 기록</h2>
      {stats.recent.length === 0 ? <p>아직 봉헌 기록이 없습니다.</p> : <ul className="history">
        {stats.recent.map((row) => <li key={row.id}>
          <time dateTime={row.createdAt.toISOString()}>{formatDate(row.createdAt)}</time> · {row.group?.name ?? '개인 봉헌'} · {prayers[row.prayerType].label} {formatCount(row.count)}{prayers[row.prayerType].unit}
        </li>)}
      </ul>}
    </section>
    <PinChangeForm />
    <AccountControls groups={groups} initial={selected} />
  </>;
}
