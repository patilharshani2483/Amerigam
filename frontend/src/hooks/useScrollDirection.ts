import { useEffect, useState } from 'react';

/** 'down' while the user scrolls down past a threshold; used to tuck the mobile dock away. */
export function useScrollDirection(threshold = 8) {
  const [dir, setDir] = useState<'up' | 'down'>('up');
  useEffect(() => {
    let last = window.scrollY;
    let current: 'up' | 'down' = 'up';
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (Math.abs(y - last) > threshold) {
          const next = y > last && y > 120 ? 'down' : 'up';
          // only when it actually flips: a same-value setState on every frame still re-renders the page
          if (next !== current) {
            current = next;
            setDir(next);
          }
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
