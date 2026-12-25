import { useEffect, useState } from 'react';

/** 'down' while the user scrolls down past a threshold; used to tuck the mobile dock away. */
export function useScrollDirection(threshold = 8) {
  const [dir, setDir] = useState<'up' | 'down'>('up');
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (Math.abs(y - last) > threshold) {
          setDir(y > last && y > 120 ? 'down' : 'up');
          last = y;
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return dir;
}
