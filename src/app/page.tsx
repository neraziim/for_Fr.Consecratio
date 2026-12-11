import type { Metadata } from 'next';
import Link from 'next/link';
import { Totals } from '@/components/totals';
import { formatCount } from '@/constants/prayers';
import { campaign } from '@/server/repositories/campaign';
import { statistics } from '@/server/services/stats';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const current = await campaign().catch(() => null);
  if (!current) return {};
  const title = current.title;
  const description =
    current.description || '신부님을 위한 감사의 기도를 함께 봉헌합니다.';
  const origin = process.env.APP_ORIGIN;
  return {
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      locale: 'ko_KR',
      type: 'website',
      ...(origin ? { url: origin } : {}),
    },
  };
}

export default async function Home() {
  const [current, stats] = await Promise.all([campaign(), statistics()]);
  const priest = [current.priestName, current.priestBaptismName]
    .filter(Boolean)
    .join(' ');
  return (
    <>
      <section className="hero">

        <h1>
          {priest} {current.title}
        </h1>
        <div className="actions">
          <Link className="button primary" href="/offering">
            기도 봉헌하기
          </Link>
          <Link className="button" href="/dashboard">
            단체별 현황
          </Link>
        </div>
      </section>
      <section className="card">
        <h2>함께 봉헌한 기도</h2>
        <p>
          <strong>{formatCount(BigInt(stats.people))}명</strong>이 기도를
          봉헌했습니다.
        </p>
        <Totals totals={stats.totals} />
      </section>
    </>
  );
}
