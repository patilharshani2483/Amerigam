import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { postApi } from '../../api/endpoints';
import type { Post } from '../../types';
import { Sheet } from '../common/Sheet';
import { Icon } from '../common/Icon';
import { Avatar } from '../common/Avatar';
import { VerifiedBadge } from '../common/VerifiedBadge';
import { AnimatedCounter } from '../animations/AnimatedCounter';
import { cx, timeAgo } from '../../utils/format';

/**
 * AP popup for a post: the total AP (Respect) it has earned, your own give / take-back button, and
 * the people who gave it, newest first. The list comes from the server, so the numbers are real.
 */
export function ApSheet({
  post,
  open,
  onClose,
  respect,
  isMine,
  pending,
  onToggle,
}: {
  post: Post;
  open: boolean;
  onClose: () => void;
  respect: { on: boolean; n: number };
  isMine: boolean;
  pending: boolean;
  onToggle: () => void;
}) {
  const list = useQuery({
    queryKey: ['respects', post.id, respect.n],
    queryFn: () => postApi.respects(post.id),
    enabled: open,
    staleTime: 10_000,
  });
  const users = list.data?.users ?? [];

  return (
    <Sheet open={open} onClose={onClose} title="AP" variant="center">
      <div className="ap-pop">
        <motion.div
          className="ap-pop__hero"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 20 }}
        >
          <span className="ap-pop__icon" aria-hidden>
            <Icon name={respect.on ? 'respect-fill' : 'respect'} size={34} />
          </span>
          <span className="ap-pop__count">
            <AnimatedCounter value={respect.n} />
          </span>
          <span className="ap-pop__unit">AP on this post</span>
        </motion.div>

        <p className="ap-pop__note t-sm t-muted">
          {isMine
            ? 'This is your post: you can’t give AP to yourself.'
            : respect.on
              ? 'You gave this post AP.'
              : `Give AP to ${post.author.displayName} if this post deserves it.`}
        </p>

        {!isMine && (
          <button type="button" className={cx('btn btn--block', respect.on ? 'btn--surface' : 'btn--accent')} disabled={pending} onClick={onToggle}>
            <Icon name={respect.on ? 'respect-fill' : 'respect'} size={18} />
            {respect.on ? 'Take back your AP' : 'Give AP'}
          </button>
        )}

        <h3 className="ap-pop__title">Given by</h3>
        {list.isLoading && <div className="spinner" style={{ margin: '16px auto' }} />}
        {list.isError && <p className="t-sm t-muted">Couldn’t load who gave AP.</p>}
        {list.isSuccess && users.length === 0 && <p className="t-sm t-muted">No AP yet. Be the first.</p>}
        {users.length > 0 && (
          <ul className="ap-pop__list">
            {users.map((u, i) => (
              <motion.li key={u.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
                <Link to={`/u/${u.username}`} className="ap-pop__user" onClick={onClose}>
                  <Avatar src={u.avatarUrl} name={u.displayName} size={40} />
                  <span className="grow">
                    <b className="ap-pop__name">
                      {u.displayName}
                      {u.verified && <VerifiedBadge size={14} org={u.isOrganization} />}
                    </b>
                    <span className="t-xs t-faint">@{u.username}</span>
                  </span>
                  <span className="t-xs t-faint">{timeAgo(u.givenAt)}</span>
                </Link>
              </motion.li>
            ))}
          </ul>
        )}
        {list.data && list.data.count > users.length && <p className="t-xs t-faint t-center">and {list.data.count - users.length} more</p>}
      </div>
    </Sheet>
  );
}
