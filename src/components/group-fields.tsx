'use client';

import { useState } from 'react';
import { RestrictionNotice } from './restriction-notice';
import type { GroupOption } from './api';

export function GroupFields({ groups, selected, onChange }: {
  groups: GroupOption[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const [blocked, setBlocked] = useState<number | null>(null);
  return <fieldset>
    <legend>소속 단체</legend>
    <p className="muted">여러 단체를 선택하거나 개인으로 참여할 수 있습니다.</p>
    {groups.length === 0 && <p>현재 선택할 수 있는 단체가 없습니다.</p>}
    {groups.map((group) => {
      const checked = selected.includes(group.id);
      return <div key={group.id}>
        <label className="check">
          <input type="checkbox" checked={checked}
            disabled={(group.isRestricted && checked) || (!group.isRestricted && !group.isActive && !checked)}
            onChange={() => {
              if (group.isRestricted) {
                setBlocked(group.id);
                return;
              }
              setBlocked(null);
              onChange(checked ? selected.filter((id) => id !== group.id) : [...selected, group.id]);
            }} />
          <span>{group.isRestricted && '🔒 '}{group.name}
            {group.isRestricted && (checked ? ' (운영자 등록)' : '')}
            {!group.isActive && ' (신규 봉헌 중지)'}</span>
        </label>
        {blocked === group.id && <RestrictionNotice name={group.name} />}
      </div>;
    })}
  </fieldset>;
}
