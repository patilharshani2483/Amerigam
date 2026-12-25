import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { userApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Icon } from '../common/Icon';

export function NotificationBell() {
  const { user } = useAuth();
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: userApi.notifications, enabled: !!user, refetchInterval: 60_000 });
  const unread = data?.unread ?? 0;
  return (
    <Link to="/notifications" className="icon-btn" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} style={{ position: 'relative' }}>
      <Icon name="bell" size={26} stroke={1.6} />
      {unread > 0 && <span className="badge-dot">{unread > 9 ? '9+' : unread}</span>}
    </Link>
  );
}
