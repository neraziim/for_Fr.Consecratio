import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import '@/styles/global.css';

export const metadata: Metadata = {
  title: { default: '기도 봉헌', template: '%s | 기도 봉헌' },
  description: '신부님을 위한 감사의 기도를 함께 봉헌합니다.',
  icons: {
    icon: { url: '/favicon-96x96.png', type: 'image/png', sizes: '96x96' },
  },
};

export const runtime = 'nodejs';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header>
          <nav aria-label="주 메뉴">
            <Image
              className="hero-emblem"
              src="/favicon-96x96.png"
              width={40}
              height={40}
              alt=""
            />
            <Link href="/">기도 봉헌</Link>
            <Link href="/dashboard">단체별 현황</Link>
            <Link href="/my">나의 봉헌</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer>

        </footer>
      </body>
    </html>
  );
}
