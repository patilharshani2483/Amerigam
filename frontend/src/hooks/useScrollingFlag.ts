import { useEffect } from 'react';

/**
 * Sets `data-scrolling` on <html> while the page is being scrolled (cleared 180ms after the last
 * scroll event). CSS uses it to pause purely decorative idle loops — the dock's glow rings — so
 * the scroll itself gets the whole frame budget. No React state: nothing re-renders.
 */
export function useScrollingFlag() {
  useEffect(() => {
    const root = document.documentElement;
    let timer = 0;
    let on = false;
    const onScroll = () => {
      if (!on) {
        on = true;
        root.dataset.scrolling = '';
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        on = false;
        delete root.dataset.scrolling;
      }, 180);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
      delete root.dataset.scrolling;
    };
  }, []);
}
