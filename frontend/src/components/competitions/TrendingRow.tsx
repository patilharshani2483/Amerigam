import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { competitionApi } from '../../api/endpoints';
import { SmartImage } from '../common/SmartImage';
import { Icon } from '../common/Icon';

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/**
 * Streaming-style "Trending now" shelf above the feed: competition posters in a horizontal row. On a
 * mouse, the poster under the pointer grows and slides up its details; on touch it simply scrolls.
 * Real data only (the competitions API); renders nothing if there are none.
 */
export function TrendingRow() {
  const list = useQuery({ queryKey: ['competitions', 'trending'], queryFn: () => competitionApi.list() });
  const items = (list.data ?? []).slice(0, 10);
  if (items.length === 0) return null;
  return (
    <section className="shelf" aria-label="Trending competitions">
      <div className="shelf__head">
        <h2 className="shelf__title display">Trending now</h2>
        <Link to="/competitions" className="shelf__all">
          See all <Icon name="chevron-right" size={16} />
        </Link>
      </div>
      <div className="shelf__track">
        {items.map((c, i) => (
          <Link key={c.id} to={`/competitions/${c.slug}`} className="shelf__card" style={{ '--i': i } as CSSProperties} aria-label={c.title}>
            <SmartImage src={c.posterUrl} alt={c.title} eager={i < 3} />
            <span className="shelf__rank display" aria-hidden>
              {i + 1}
            </span>
            <span className="shelf__info">
              <span className="shelf__cat">{c.category}</span>
              <b className="shelf__name">{c.title}</b>
              <span className="shelf__date">
                {when(c.startsAt)} · {c.venue}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
