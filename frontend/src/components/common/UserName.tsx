import { Link } from 'react-router-dom';
import type { PublicUser } from '../../types';
import { VerifiedBadge } from './VerifiedBadge';
import { cx } from '../../utils/format';

/** Display name + verified badge + optional @handle (below, or inline beside the name), linked to the profile. */
export function UserName({ user, handle = true, inline = false, className, size = 'md' }: { user: Pick<PublicUser, 'username' | 'displayName' | 'verified' | 'isOrganization'>; handle?: boolean; /** @handle on the same line as the name */ inline?: boolean; className?: string; size?: 'md' | 'lg' }) {
  return (
    <Link to={`/u/${user.username}`} className={cx('username', `username--${size}`, inline && 'username--inline', className)}>
      <span className="username__name">
        <span className="ellipsis">{user.displayName}</span>
        {user.verified && <VerifiedBadge size={size === 'lg' ? 17 : 14} org={user.isOrganization} />}
      </span>
      {handle && <span className="username__handle ellipsis">@{user.username}</span>}
    </Link>
  );
}
