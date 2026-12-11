import { formatCount, prayers, prayerTypes, type PrayerType } from '@/constants/prayers';

export function Totals({ totals }: { totals: Partial<Record<PrayerType, string>> }) {
  return <dl>{prayerTypes.map((key) => (
    <div key={key}><dt>{prayers[key].label}</dt><dd>{formatCount(BigInt(totals[key] ?? 0))}{prayers[key].unit}</dd></div>
  ))}</dl>;
}
