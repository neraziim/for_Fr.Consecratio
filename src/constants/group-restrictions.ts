export const youthCommittee = '청소년위원회';

export function restrictionNotice(name: string) {
  return name === youthCommittee
    ? { title: '자네...위원회에 관심있는가?😏', body: '' }
    : { title: '선택 권한이 필요합니다', body: '이 단체는 운영자가 등록한 소속 회원만 선택할 수 있습니다.' };
}
