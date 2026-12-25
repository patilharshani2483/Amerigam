import { Link } from 'react-router-dom';
import type { UserStats } from '../../types';
import { Icon } from '../common/Icon';
import { AnimatedCounter } from '../animations/AnimatedCounter';
import { cx } from '../../utils/format';

export const PROFILE_TABS = [
  { id: 'photos', icon: 'gallery', label: 'Photos' },
  { id: 'achievements', icon: 'medal', label: 'Achievements' },
  { id: 'memories', icon: 'book-heart', label: 'Personal memories' },
  { id: 'communities', icon: 'planet', label: 'Communities' },
  { id: 'about', icon: 'info', label: 'About' },
] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number]['id'];

/** Left edge tab rail (gallery · medal · memories · planet · info). */
export function TabRail({ active, onChange, dot }: { active: ProfileTab; onChange: (t: ProfileTab) => void; dot?: ProfileTab }) {
  return (
    <nav className="tab-rail" aria-label="Profile sections" role="tablist">
      {PROFILE_TABS.map((t) => (
        <button key={t.id} role="tab" aria-selected={active === t.id} aria-label={t.label} title={t.label} className={cx('tab-rail__btn', active === t.id && 'is-active')} onClick={() => onChange(t.id)}>
          <Icon name={t.icon} size={active === t.id ? 30 : 24} stroke={1.4} />
          {dot === t.id && <span className="tab-rail__dot" />}
        </button>
      ))}
    </nav>
  );
}

/** Right edge red stats pill: Respect · Star (prediction accuracy) · Rank · Tickets. */
export function StatsPill({ stats }: { stats: UserStats }) {
  return (
    <aside className="stats-pill" aria-label="Stats">
      <div className="stats-pill__item" title="Respect received">
        <Icon name="respect" size={22} />
        <AnimatedCounter value={stats.respect} format="compact" />
      </div>
      <div className="stats-pill__item" title="Prediction accuracy">
        <Icon name="star" size={22} />
        <AnimatedCounter value={stats.accuracy} suffix="%" />
      </div>
      <Link to="/ranking" className="stats-pill__item" title="Ranking position">
        <Icon name="ranking" size={22} />
        <AnimatedCounter value={stats.rank} />
      </Link>
      <div className="stats-pill__item" title="Tickets & participations">
        <Icon name="ticket" size={24} />
        <AnimatedCounter value={stats.tickets} />
      </div>
    </aside>
  );
}
