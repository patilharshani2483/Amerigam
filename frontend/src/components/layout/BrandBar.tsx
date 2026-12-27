import { useNavigate } from 'react-router-dom';
import { LogoMark } from '../common/Logo';
import { NotificationBell } from '../navigation/NotificationBell';

/**
 * The Amerigam top bar (logo · wordmark · notifications) shown above every page, matching the home
 * header. It sits in the normal page flow, so it scrolls away as you read; the page's own sticky title
 * bar then takes the top. Logging out lives on your profile.
 */
export function BrandBar() {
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
        </div>
      </div>
    </header>
  );
}
