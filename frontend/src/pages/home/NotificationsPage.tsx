import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../../api/endpoints';
import { PageHeader } from '../../components/common/PageHeader';
import { Avatar } from '../../components/common/Avatar';
import { Icon } from '../../components/common/Icon';
import { EmptyState, ErrorState, Loader } from '../../components/common/States';
import { Reveal } from '../../components/animations/Reveal';
import { cx, timeAgo } from '../../utils/format';

const ICON: Record<string, string> = { RESPECT: 'respect', COMMENT: 'cards', REPLY: 'reply', FOLLOW: 'user-plus', MAIL: 'mail', INVITE: 'planet', ACHIEVEMENT: 'medal', BOOKING: 'ticket', PARTICIPATION: 'trophy', PREDICTION: 'star' };

/** how many of the newest notifications show before "View all" */
const LATEST = 5;

export default function NotificationsPage() {
  const [showAll, setShowAll] = useState(false);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: userApi.notifications });
  const read = useMutation({ mutationFn: userApi.readNotifications, onSuccess: () => void qc.invalidateQueries({ queryKey: ['notifications'] }) });
  const unread = q.data?.unread ?? 0;
  const all = [...(q.data?.items ?? [])].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const items = showAll ? all : all.slice(0, LATEST);
  const hidden = all.length - LATEST;
  useEffect(() => {
    if (unread > 0) {
      const t = window.setTimeout(() => read.mutate(), 1500);
      return () => window.clearTimeout(t);
    }
  }, [unread]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page">
      <PageHeader back title="Notifications" variant="bold" />
      <div className="px">
        {q.isLoading && <Loader />}
        {q.isError && <ErrorState error={q.error} onRetry={() => void q.refetch()} />}
        {q.data && q.data.items.length === 0 && <EmptyState icon="bell" title="You’re all caught up" />}
        <ul className="notif-list">
          {items.map((n, i) => {
            const body = (
              <>
                {n.actor ? <Avatar src={n.actor.avatarUrl} name={n.actor.displayName} size={44} /> : (
                  <span className="notif__icon">
                    <Icon name={ICON[n.type] ?? 'bell'} size={20} />
                  </span>
                )}
                <span className="grow">{n.message}</span>
                <span className="t-xs t-muted">{timeAgo(n.createdAt)}</span>
              </>
            );
            return (
              <Reveal as="li" key={n.id} delay={Math.min(i, 8) * 0.03}>
                {n.link ? (
                  <Link to={n.link} className={cx('notif', !n.readAt && 'is-unread')}>
                    {body}
                  </Link>
                ) : (
                  <div className={cx('notif', !n.readAt && 'is-unread')}>{body}</div>
                )}
              </Reveal>
            );
          })}
        </ul>
        {hidden > 0 && (
          <button type="button" className="btn btn--surface btn--block notif-more" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
            {showAll ? 'Show less' : `View all (${all.length})`}
            <span className={showAll ? 'notif-more__icon is-open' : 'notif-more__icon'} aria-hidden>
              <Icon name="chevron-down" size={18} />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
