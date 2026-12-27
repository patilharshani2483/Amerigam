import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Scroll position of every visited history entry (location.key → scrollY), for Back / Forward. */
const saved = new Map<string, number>();

/** Where a page should open: where you left it when you come back with Back / Forward, else the top. */
export function scrollTargetFor(key: string, pop: boolean) {
  return pop ? (saved.get(key) ?? 0) : 0;
}

/** True while a page is being put back at its old position (its clamped scroll events are not saved). */
export const restoring = { on: false };

/**
 * Remembers the scroll position of the page being read. Pages inside the app shell are scrolled by
 * PageTransition once the new page is actually on screen (so the old page never jumps to the top
 * while it fades out); pages outside the shell (login, legal) simply open at the top.
 */
export function ScrollManager() {
  const { pathname, key } = useLocation();
  useEffect(() => {
    const onScroll = () => { if (!restoring.on) saved.set(key, window.scrollY); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [key]);
  useEffect(() => {
    if (!document.querySelector('.shell__main')) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}
