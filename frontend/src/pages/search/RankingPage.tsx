import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, useScroll, useTransform } from 'framer-motion';
import { userApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Icon } from '../../components/common/Icon';
import { Avatar } from '../../components/common/Avatar';
import { ErrorState, Skeleton } from '../../components/common/States';
import { Reveal } from '../../components/animations/Reveal';
import { TiltCard } from '../../components/animations/TiltCard';
import { compact, cx } from '../../utils/format';

/** Ranking Page: podium hero for the top 3, numbered pill rows, your own row pinned in red. */
export default function RankingPage() {
  const { user } = useAuth();
  const ranking = useQuery({ queryKey: ['ranking'], queryFn: userApi.ranking });
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 300], [0, 60]);
  const heroScale = useTransform(scrollY, [0, 300], [1, 0.92]);
  const items = ranking.data?.items ?? [];
  const top = items.slice(0, 3);
  const rest = items.slice(3);
  const me = ranking.data?.me;
  // Your own row stays pinned at the bottom until the real row scrolls into view.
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
      <header className="page-header">
        <div className="page-header__side">
          <span className="icon-btn" aria-hidden>
            <Icon name="ranking" size={26} />
          </span>
        </div>
        <h1 className="page-header__title display">Ranking</h1>
        <div className="page-header__side" />
      </header>

      <motion.div className="ranking__hero" style={{ y: heroY, scale: heroScale }}>
        <div className="ranking__blob" aria-hidden />
        <img className="ranking__art" src="/assets/graphics/ranking-hero.jpg" alt="Top members" />
        <div className="ranking__podium">
          {top.map((u, i) => (
            <Link key={u.id} to={`/u/${u.username}`} className={cx('podium', `podium--${i + 1}`)}>
              <Avatar src={u.avatarUrl} name={u.displayName} size={i === 0 ? 56 : 46} ring />
              <span className="podium__rank">{i + 1}</span>
              <span className="podium__name ellipsis">{u.displayName}</span>
            </Link>
          ))}
        </div>
      </motion.div>

      <div className="ranking__list px">
        {ranking.isLoading && [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} h={56} r={18} />)}
        {ranking.isError && <ErrorState error={ranking.error} onRetry={() => void ranking.refetch()} />}
        {rest.map((u, i) => (
          <Reveal key={u.id} delay={Math.min(i, 8) * 0.035}>
            <TiltCard max={4} glare={false} className="rank-row-wrap">
              <Link ref={user?.id === u.id ? myRowRef : undefined} to={`/u/${u.username}`} className={cx('rank-row', user?.id === u.id && 'is-me')}>
                <span className="rank-row__num">{u.rank}</span>
                <span className="rank-row__name">
                  <span className="ellipsis">{u.displayName}</span>
                  <span className="rank-row__score">
                    <Icon name="respect" size={14} /> {compact(u.respectCount)}
                  </span>
                </span>
              </Link>
            </TiltCard>
          </Reveal>
        ))}
        {me && me.rank > 3 && !myRowVisible && (
          <Link to={`/u/${me.user.username}`} className="rank-row is-me rank-row--pinned">
            <span className="rank-row__num">{me.rank}</span>
            <span className="rank-row__name">
              <span className="ellipsis">{me.user.displayName}</span>
              <span className="rank-row__score">
                <Icon name="respect" size={14} /> {compact(me.respectCount)}
              </span>
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
