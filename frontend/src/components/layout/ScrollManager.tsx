import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Scroll to top on route change (keeps position for query-string-only changes like tabs). */
export function ScrollManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}
