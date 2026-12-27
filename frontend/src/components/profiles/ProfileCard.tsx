import { useState } from 'react';
import { RichText } from '../common/RichText';
import type { Profile } from '../../types';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { VerifiedBadge } from '../common/VerifiedBadge';
import { cx } from '../../utils/format';

/** Renders bio text with @mentions linked (mockup: "F1 World Champion @redbullracing | Keep Pushing the limit"). */
export { RichText } from '../common/RichText';

interface Props {
  profile: Profile;
  onShare: () => void;
  onMenu: () => void;
  onFollow: () => void;
  onMessage: () => void;
  followPending?: boolean;
}

export function ProfileCard({ profile, onShare, onMenu, onFollow, onMessage, followPending }: Props) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="pcard glass">
      <div className="pcard__top">
        <Avatar src={profile.avatarUrl} name={profile.displayName} size={58} />
        <div className="pcard__names">
          <span className="pcard__name">
            {profile.displayName}
            {profile.verified && <VerifiedBadge size={17} org={profile.isOrganization} />}
          </span>
          <span className="pcard__handle">@{profile.username}</span>
        </div>
        <button className="icon-btn icon-btn--sm" onClick={onShare} aria-label="Share profile">
          <Icon name="share" size={22} />
        </button>
        <button className="icon-btn icon-btn--sm" onClick={onMenu} aria-label="Profile options">
          <Icon name="more-v" size={22} />
        </button>
      </div>
      {profile.bio && (
        <p className={cx('pcard__bio', expanded && 'is-open')} onClick={() => setExpanded((v) => !v)}>
          <RichText text={profile.bio} />
        </p>
      )}
      {!profile.isMe && !profile.isSystem && (
        <div className="pcard__actions">
          <button className={cx('btn btn--sm', profile.isFollowing ? 'btn--surface' : 'btn--accent')} onClick={onFollow} disabled={followPending}>
            <Icon name={profile.isFollowing ? 'check' : 'plus'} size={16} stroke={2.2} /> {profile.isFollowing ? 'Connected' : 'Connect'}
          </button>
          <button className="btn btn--sm btn--surface" onClick={onMessage}>
            <Icon name="mail" size={16} /> Message
          </button>
          <span className="t-xs t-muted">
            {profile.stats.followers.toLocaleString()} connections
          </span>
        </div>
      )}
    </section>
  );
}
