'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className="card">
    <h1>기도 공간을 불러오지 못했습니다</h1>
    <p>잠시 후 다시 시도해 주세요.</p>
    <button className="primary" type="button" onClick={reset}>다시 시도</button>
  </section>;
}
