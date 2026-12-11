import { restrictionNotice, youthCommittee } from '@/constants/group-restrictions';
import { AppError } from '@/server/errors';

type Group = { id: number; name: string; isActive: boolean; isRestricted: boolean };

export function membershipChanges(options: Group[], requested: number[], existing: number[] = []) {
  const groups = new Map(options.map((group) => [group.id, group]));
  const current = new Set(existing);
  const selected = new Set(requested);
  const additions = requested.filter((id) => !current.has(id));

  for (const id of requested) {
    const group = groups.get(id);
    if (!group || (!current.has(id) && !group.isActive)) {
      throw new AppError(422, '선택할 수 없는 단체가 포함되어 있습니다.');
    }
    if (!current.has(id) && group.isRestricted) {
      const message = group.name === youthCommittee
        ? '청소년위원회는 위원만 선택할 수 있습니다.'
        : restrictionNotice(group.name).body;
      throw new AppError(422, message);
    }
  }

  const removals = existing.filter((id) => groups.get(id)?.isRestricted === false && !selected.has(id));
  return { additions, removals };
}
