import { memo } from 'react';
import { Link } from 'react-router-dom';
import type { MailThreadSummary } from '../../types';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { VerifiedBadge } from '../common/VerifiedBadge';
import { MailAttachmentPreview } from './MailAttachments';
import { cx, mailTime } from '../../utils/format';

/** Mailbox Home row: avatar, sender + badge, time, subject line, star, inline attachment preview. */
export const MailRow = memo(function MailRow({ thread, onStar }: { thread: MailThreadSummary; onStar: (t: MailThreadSummary) => void }) {
  const who = thread.counterpart;
  const attachment = thread.preview?.attachments[0];
  return (
    <li className={cx('mail-row', thread.unread && 'is-unread')}>
      {who ? (
        <Link to={`/u/${who.username}`} className="mail-row__avatar" aria-label={`View ${who.displayName}'s profile`}>
          <Avatar src={who.avatarUrl} name={who.displayName} size={58} />
        </Link>
      ) : (
        <span className="mail-row__avatar">
          <Avatar src={null} name="Amerigam" size={58} />
        </span>
      )}
      <Link to={`/mailbox/${thread.id}`} className="mail-row__link">
        <div className="mail-row__body">
          <div className="mail-row__top">
            <span className="mail-row__name">
              <span className="ellipsis">{who?.displayName ?? 'Amerigam'}</span>
              {who?.verified && <VerifiedBadge size={16} org={who?.isOrganization} />}
            </span>
            <time className="mail-row__time">{mailTime(thread.lastMessageAt)}</time>
          </div>
          <p className="mail-row__subject ellipsis">{thread.subject}</p>
          {attachment && (
            <div className="mail-row__attachment">
              <MailAttachmentPreview attachment={attachment} />
            </div>
          )}
        </div>
      </Link>
      <button className={cx('mail-row__star', thread.starred && 'is-on')} aria-pressed={thread.starred} aria-label={thread.starred ? 'Unstar' : 'Star'} onClick={() => onStar(thread)}>
        <Icon name={thread.starred ? 'star-fill' : 'star'} size={18} />
      </button>
      {thread.unread && <span className="mail-row__dot" aria-label="Unread" />}
    </li>
  );
});
