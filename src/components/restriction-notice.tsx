import { restrictionNotice } from '@/constants/group-restrictions';

export function RestrictionNotice({ name, onDismiss }: { name: string; onDismiss?: () => void }) {
  const { title, body } = restrictionNotice(name);
  return <div className="feedback" role="status">
    <h3>{title}</h3>
    <p>{body}</p>
    {onDismiss && <button type="button" onClick={onDismiss}>닫기</button>}
  </div>;
}
