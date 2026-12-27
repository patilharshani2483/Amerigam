import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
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
 * Mobile / tablet, movable (drag the grip or long-press; useMovableDock):
 * - on a side or floating: a round fan. Only your profile circle shows, tucked half into the edge and
 *   dimmed; tap it and Home, Explore, Ranking and Competition fan out around it on a half circle.
 * - at the bottom: a regular full-width app tab bar with all five, like Instagram.
 * Desktop: left navigation rail.
 */
export function NavDock({ onCreate }: Props) {
  const { user } = useAuth();
  const unread = useUnreadMail();
  const { pathname } = useLocation();
  const profileTo = user ? `/u/${user.username}` : '/login';
  const onProfile = !!user && pathname.startsWith(`/u/${user.username}`);
  const dock = useMovableDock();

  // The mobile menu is a round fan: Home sits on its own, and tapping it fans the other circles out
  // around it on a half circle (--a, ±66°, staggered by --k). The fan always opens toward the free
  // part of the screen (--fan-base): right from the left edge, left from the right edge, up from the
  // bottom; floating, it points away from the nearest edges (diagonally out of a corner).
  const { edge, x, y } = dock.place;
  const fanBase = (() => {
    if (edge === 'left') return 0;
    if (edge === 'right') return 180;
    if (edge === 'bottom') return -90;
    const vx = x < 0.33 ? 1 : x > 0.67 ? -1 : 0;
    const vy = y < 0.3 ? 1 : y > 0.7 ? -1 : 0;
    if (!vx && !vy) return x < 0.5 ? 0 : 180;
    return Math.round((Math.atan2(vy, vx) * 180) / Math.PI);
  })();
  // keep the reading order (Explore → Profile) top-to-bottom / left-to-right whichever way it opens
  const fanSign = Math.cos((fanBase * Math.PI) / 180) < -0.01 || fanBase === 90 ? -1 : 1;
  const arc = (k: number) => ({ '--a': `${fanSign * (-66 + k * 44)}deg`, '--k': k }) as CSSProperties;

  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname, edge]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Element;
      // the scrim closes on its own click, so that tap is swallowed instead of reaching the page
      if (!dock.ref.current?.contains(t) && !t.closest?.('.tabbar-scrim')) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open, dock.ref]);
  const close = () => setOpen(false);
  const bottom = edge === 'bottom';
  const onLauncher = (e: MouseEvent) => {
    if (!open) {
      e.preventDefault(); // first tap only opens the menu
      setOpen(true);
    } else setOpen(false);
  };
  const hidden = (show: boolean) => (show ? {} : { 'aria-hidden': true, tabIndex: -1 });

  return (
    <>
      {/* Mobile / tablet menu. While it is open, a soft scrim sets it apart from the page; a tap on
          the scrim only closes the menu (it never reaches the page underneath). */}
      <div className={cx('tabbar-scrim', open && 'is-on')} aria-hidden="true" onClick={close} />
      <div
        ref={dock.ref}
        className="tabbar"
        data-edge={edge}
        data-open={bottom ? undefined : String(open)}
        style={{ ...dock.style, '--fan-base': `${fanBase}deg` } as CSSProperties}
        {...dock.handlers}
      >
        <svg className="tabbar__arc" viewBox="-1 -1 2 2" aria-hidden="true">
          <path d="M0.407 -0.914 A1 1 0 0 1 0.407 0.914" vectorEffect="non-scaling-stroke" />
          <path className="tabbar__comet" d="M0.407 -0.914 A1 1 0 0 1 0.407 0.914" pathLength={1} vectorEffect="non-scaling-stroke" />
        </svg>
        {/* glass cradle the Home button sits in, attached to the nearest screen edge */}
        <span className="tabbar__cradle" aria-hidden="true" />
        <span className="tabbar__grip" role="presentation" title="Drag to move the menu" />
        <nav className="tabbar__bar" aria-label="Primary">
          {bottom ? (
            // bottom: a plain app tab bar (Home · Explore · Ranking · Competition · Profile), always visible
            <>
              {TABS.map((t) => (
                <NavLink key={t.to} to={t.to} end={'end' in t ? t.end : undefined} className={({ isActive }) => cx('tabbar__item', isActive && 'is-active')} aria-label={t.label}>
                  {({ isActive }) => <Icon name={isActive ? `${t.icon}-fill` : t.icon} size={25} stroke={1.7} />}
                </NavLink>
              ))}
              <NavLink to={profileTo} className={cx('tabbar__item', onProfile && 'is-active')} aria-label="Profile">
                <Avatar src={user?.avatarUrl} name={user?.displayName ?? 'Profile'} size={28} className="tabbar__avatar" glow={onProfile} />
              </NavLink>
            </>
          ) : (
            // side / floating: your profile is the round launcher; Home, Explore, Ranking and
            // Competition fan out around it (no captions)
            <>
              <NavLink
                to={profileTo}
                className={cx('tabbar__item tabbar__launcher', onProfile && 'is-active')}
                aria-label={open ? 'Profile' : 'Open menu'}
                aria-expanded={open}
                onClick={onLauncher}
              >
                <Avatar src={user?.avatarUrl} name={user?.displayName ?? 'Profile'} size={30} className="tabbar__avatar" glow />
                <span className="tabbar__fx" aria-hidden="true">
                  <span className="tabbar__sonar" />
                  <span className="tabbar__sonar" />
                  <span className="tabbar__orbit" />
                </span>
                <span className="tabbar__hint" aria-hidden="true" />
              </NavLink>
              {TABS.map((t, i) => (
                <NavLink
                  key={t.to}
                  to={t.to}
                  end={'end' in t ? t.end : undefined}
                  className={({ isActive }) => cx('tabbar__item', isActive && 'is-active')}
                  aria-label={t.label}
                  title={t.label}
                  {...hidden(open)}
                  onClick={close}
                  style={arc(i)}
                >
                  {({ isActive }) => <Icon name={isActive ? `${t.icon}-fill` : t.icon} size={25} stroke={1.7} />}
                </NavLink>
              ))}
            </>
          )}
        </nav>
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
            <Avatar src={user?.avatarUrl} name={user?.displayName ?? 'Profile'} size={26} glow />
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
              <Avatar src={user.avatarUrl} name={user.displayName} size={40} glow online />
              <span className="grow t-sm t-muted">{user.credits.toLocaleString()} CAP</span>
            </NavLink>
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
