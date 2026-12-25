import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { mailApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Icon } from '../common/Icon';
import { Avatar } from '../common/Avatar';
import { Wordmark } from '../common/Logo';
import { cx } from '../../utils/format';
import { useMovableDock } from '../../hooks/useMovableDock';

interface Props {
  onCreate: () => void;
}

/** The five main tabs, in the client's order. */
const TABS = [
  { to: '/', icon: 'home', label: 'Home', end: true },
  { to: '/search', icon: 'explore', label: 'Explore' },
  { to: '/ranking', icon: 'ranking', label: 'Ranking' },
  { to: '/competitions', icon: 'trophy', label: 'Competition' },
] as const;

const MORE = [
  { to: '/mailbox', icon: 'mail', label: 'Mailbox' },
  { to: '/predict', icon: 'respect', label: 'Predict' },
  { to: '/saved', icon: 'bookmark', label: 'Saved' },
];

function useUnreadMail() {
  const { user } = useAuth();
  const { data } = useQuery({ queryKey: ['mail', 'unread'], queryFn: mailApi.unread, enabled: !!user, refetchInterval: 60_000 });
  return data?.unread ?? 0;
}

/**
 * Mobile: an Apple-Music-style floating glass tab bar — icons only, the active tab sits on a
 * soft capsule that glides between tabs, with the "new post" button in its own glass circle
 * beside it. It starts as a left sidebar and can be moved anywhere: drag its grip (or long-press it)
 * to dock it on either edge, at the bottom, or leave it floating (see useMovableDock).
 * Desktop: left navigation rail.
 */
export function NavDock({ onCreate }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const unread = useUnreadMail();
  const { pathname } = useLocation();
  const profileTo = user ? `/u/${user.username}` : '/login';
  const onProfile = !!user && pathname.startsWith(`/u/${user.username}`);
  const dock = useMovableDock();

  return (
    <>
      {/* Mobile / tablet tab bar */}
      <div
        ref={dock.ref}
        className="tabbar"
        data-edge={dock.place.edge}
        style={dock.style}
        {...dock.handlers}
      >
        <span className="tabbar__grip" role="presentation" title="Drag to move the menu" />
        <nav className="tabbar__bar glass" aria-label="Primary">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={'end' in t ? t.end : undefined} className={({ isActive }) => cx('tabbar__item', isActive && 'is-active')} aria-label={t.label}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="tab-pill" className="tabbar__pill" transition={{ type: 'spring', stiffness: 520, damping: 38 }} />}
                  <Icon name={isActive ? `${t.icon}-fill` : t.icon} size={25} stroke={1.7} />
                </>
              )}
            </NavLink>
          ))}
          <NavLink to={profileTo} className={cx('tabbar__item', onProfile && 'is-active')} aria-label="Profile">
            {onProfile && <motion.span layoutId="tab-pill" className="tabbar__pill" transition={{ type: 'spring', stiffness: 520, damping: 38 }} />}
            <Avatar src={user?.avatarUrl} name={user?.displayName ?? 'Profile'} size={28} className="tabbar__avatar" />
          </NavLink>
        </nav>
        <button className="tabbar__create glass" onClick={onCreate} aria-label="New post">
          <Icon name="plus" size={24} stroke={2} />
        </button>
      </div>

      {/* Desktop rail */}
      <nav className="rail" aria-label="Primary">
        <div className="rail__brand">
          <Wordmark />
        </div>
        <div className="rail__group">
          {TABS.map((t) => (
            <RailLink key={t.to} to={t.to} icon={t.icon} label={t.label} end={'end' in t ? t.end : undefined} />
          ))}
          <NavLink to={profileTo} className={cx('rail__link', onProfile && 'is-active')}>
            <Avatar src={user?.avatarUrl} name={user?.displayName ?? 'Profile'} size={24} />
            <span>Profile</span>
          </NavLink>
        </div>
        <div className="rail__label">More</div>
        <div className="rail__group">
          {MORE.map((item) => (
            <RailLink key={item.to} {...item} badge={item.to === '/mailbox' ? unread : 0} />
          ))}
          {user?.role === 'ADMIN' && <RailLink to="/admin" icon="shield" label="Admin" />}
        </div>
        <button className="btn btn--accent btn--block rail__create" onClick={onCreate}>
          <Icon name="plus" size={20} stroke={2} /> New post
        </button>
        {user && (
          <div className="rail__me">
            <NavLink to={profileTo} className="rail__me-link" aria-label="Your profile">
              <Avatar src={user.avatarUrl} name={user.displayName} size={40} />
              <span className="grow t-sm t-muted">{user.credits.toLocaleString()} CAP</span>
            </NavLink>
            <button
              className="icon-btn icon-btn--sm rail__logout"
              aria-label="Log out"
              title="Log out"
              onClick={async () => {
                await logout();
                navigate('/login', { replace: true });
              }}
            >
              <Icon name="logout" size={20} />
            </button>
          </div>
        )}
      </nav>
    </>
  );
}

function RailLink({ to, icon, label, end, badge = 0 }: { to: string; icon: string; label: string; end?: boolean; badge?: number }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => cx('rail__link', isActive && 'is-active')}>
      <Icon name={icon} size={22} />
      <span>{label}</span>
      {badge > 0 && <span className="rail__badge">{badge}</span>}
    </NavLink>
  );
}
