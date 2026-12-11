import { Totals } from '@/components/totals';
import { Refresh } from '@/components/refresh';
import { statistics } from '@/server/services/stats';
import { formatCount } from '@/constants/prayers';

export const dynamic = 'force-dynamic';
export const metadata = { title: '단체별 기도 현황' };

export default async function Dashboard() {
  const stats = await statistics();
  const personal = stats.groups.find(({ id }) => id === null);
  // statistics already orders groups by sortOrder and then ID, which stable sorting retains for ties.
  const groups = stats.groups.filter(({ id }) => id !== null).map((group) => ({
    ...group,
    sum: Object.values(group.totals).reduce((total, count) => total + BigInt(count), 0n),
  })).sort((a, b) => a.sum === b.sum ? 0 : a.sum > b.sum ? -1 : 1);

  return <>
    <h1>단체별 기도 현황</h1>
    <section aria-labelledby="overall">
      <h2 id="overall">전체 기도봉헌</h2>
      <p><strong>{formatCount(BigInt(stats.people))}명</strong>이 기도를 봉헌했습니다.</p>
      <Totals totals={stats.totals} />
    </section>
    <section aria-labelledby="groups">
      <div className="dashboard-heading">
        <h2 id="groups">단체별 현황</h2>
        <Refresh />
      </div>
      {groups.length === 0 && <p>등록된 단체가 없습니다.</p>}
      <div className="dashboard-grid">
        {groups.map((group) => <details className="dashboard-group" key={group.id}>
          <summary><strong>{group.name}</strong><span className="muted">{formatCount(BigInt(group.people ?? '0'))}명 참여</span></summary>
          <Totals totals={group.totals} />
        </details>)}
      </div>
    </section>
    {personal && <section className="card">
      <h2>{personal.name}</h2>
      <Totals totals={personal.totals} />
    </section>}
  </>;
}
