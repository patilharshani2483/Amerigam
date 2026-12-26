import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { userApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Icon } from '../../components/common/Icon';
import { Avatar } from '../../components/common/Avatar';
import { ErrorState, Skeleton } from '../../components/common/States';
import { Reveal } from '../../components/animations/Reveal';
import { cx } from '../../utils/format';

/** First name only, as on the podium name tags in the mockup. */
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/**
 * Ranking Page (updated mockup): a header bar with the podium icon, a red podium (2 · 1 · 3) with each
 * winner's avatar in a white disc and a first-name tag, then plain rows (number disc + name), with your
 * own row in red, pinned at the bottom until the real row scrolls into view.
 */
export default function RankingPage() {
  const { user } = useAuth();
  const ranking = useQuery({ queryKey: ['ranking'], queryFn: userApi.ranking });
  const items = ranking.data?.items ?? [];
  const top = items.slice(0, 3);
  const rest = items.slice(3);
  const me = ranking.data?.me;
  const myRowRef = useRef<HTMLAnchorElement | null>(null);
  const [myRowVisible, setMyRowVisible] = useState(false);
  useEffect(() => {
    const el = myRowRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setMyRowVisible(e.isIntersecting), { rootMargin: '0px 0px -90px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [items.length]);

  return (
    <div className="page ranking">
      <header className="page-header ranking__head">
        <div className="page-header__side">
          <span className="ranking__badge" aria-hidden>
            <Icon name="podium" size={26} stroke={1.6} />
          </span>
        </div>
        <h1 className="page-header__title display">Ranking</h1>
        <div className="page-header__side" />
      </header>

      <div className="ranking__stage">
        {ranking.isLoading && <Skeleton h={220} r={24} />}
        {top.length > 0 && (
          <div className="ranking__podium">
            {top.map((u, i) => (
              <Link key={u.id} to={`/u/${u.username}`} className={cx('podium', `podium--${i + 1}`)} aria-label={`${i + 1}. ${u.displayName}`}>
                <span className="podium__disc">
                  <Avatar src={u.avatarUrl} name={u.displayName} size={i === 0 ? 74 : 70} />
                </span>
                <span className="podium__name ellipsis">{firstName(u.displayName)}</span>
                <span className="podium__block">
                  <span className="podium__rank">{i + 1}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="ranking__list">
        {ranking.isLoading && [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} h={68} r={24} />)}
        {ranking.isError && <ErrorState error={ranking.error} onRetry={() => void ranking.refetch()} />}
        {rest.map((u, i) => (
          <Reveal key={u.id} delay={Math.min(i, 8) * 0.035}>
            <Link ref={user?.id === u.id ? myRowRef : undefined} to={`/u/${u.username}`} className={cx('rank-row', user?.id === u.id && 'is-me')}>
              <span className="rank-row__num">{u.rank}</span>
              <span className="rank-row__name ellipsis">{u.displayName}</span>
            </Link>
          </Reveal>
        ))}
        {me && me.rank > 3 && !myRowVisible && (
          <Link to={`/u/${me.user.username}`} className="rank-row is-me rank-row--pinned">
            <span className="rank-row__num">{me.rank}</span>
            <span className="rank-row__name ellipsis">{me.user.displayName}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
