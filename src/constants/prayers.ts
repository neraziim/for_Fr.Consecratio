export const prayerTypes = [
  'ORATIO_DOMINICA_AVE_MARIA',
  'ORATIO_PRO_SACERDOTE',
  'PRECATIO_ROSARII',
  'PRECATIO_SAGITTAE',
  'MISSA',
] as const;

export type PrayerType = typeof prayerTypes[number];

export const prayers = {
  ORATIO_DOMINICA_AVE_MARIA: { label: '주모송', unit: '회', step: 10 },
  ORATIO_PRO_SACERDOTE: { label: '사제를 위한 기도', unit: '회', step: 10 },
  PRECATIO_ROSARII: { label: '묵주기도', unit: '단', step: 5 },
  PRECATIO_SAGITTAE: { label: '화살기도', unit: '회', step: 10 },
  MISSA: { label: '미사 및 영성체', unit: '회', step: 10 },
} as const;

export const maxCount = 99999;
export const formatCount = new Intl.NumberFormat('ko-KR').format;
export const formatDate = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short',
}).format;
