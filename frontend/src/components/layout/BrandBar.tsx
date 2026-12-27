import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LogoMark } from '../common/Logo';
import { Icon } from '../common/Icon';
import { NotificationBell } from '../navigation/NotificationBell';

/**
 * The Amerigam top bar (logo · wordmark · notifications · log out) shown above every page, matching
 * the home header. It sits in the normal page flow, so it scrolls away as you read; the page's own
 * sticky title bar then takes the top.
 */
export function BrandBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="brand-bar">
      <div className="home-head__bar">
        <button className="home-head__logo" onClick={() => navigate('/')} aria-label="Amerigam home">
          <LogoMark size={44} />
        </button>
        <span className="wordmark display">amerigam</span>
        <div className="home-head__actions">
          <NotificationBell />
          {user && (
            <button
              className="icon-btn"
              aria-label="Log out"
              title="Log out"
              onClick={async () => {
                await logout();
                navigate('/login', { replace: true });
              }}
            >
              <Icon name="logout" size={24} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
