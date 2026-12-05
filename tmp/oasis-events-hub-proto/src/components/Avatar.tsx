import { avatarSrc } from '../data/media';
import type { Member } from '../data/seed';

export function Avatar({ member, size = 44 }: { member: Member; size?: number }) {
  return <img className="avatar" src={avatarSrc(member)} alt="" width={size} height={size} />;
}
