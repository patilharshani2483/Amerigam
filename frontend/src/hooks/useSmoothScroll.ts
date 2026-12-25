import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Streaming-app style smooth scrolling (Lenis) for the page that calls it.
 *
 * - Mouse wheel and trackpad scrolling glide with gentle easing. Touch keeps the phone's own
 *   native momentum, which is already smooth and what people expect on mobile.
 * - It drives the real window scroll position, so `position: sticky`, scroll events and the
 *   headline morph keep working exactly as before.
 * - Scrollable panels (sheets, dialogs, horizontal strips) scroll on their own, and it pauses
 *   while a sheet locks the page.
 * - Off for people who ask for reduced motion.
 */
export function useSmoothScroll(enabled = true) {
  useEffect(() => {
    if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1,
      allowNestedScroll: true,
      autoRaf: true,
      prevent: (node) => !!node.closest('.sheet, [role="dialog"], [data-lenis-prevent]'),
    });
    // A sheet sets body overflow:hidden while open: pause so the page underneath stays put.
    const sync = () => (document.body.style.overflow === 'hidden' ? lenis.stop() : lenis.start());
    const mo = new MutationObserver(sync);
    mo.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    return () => {
      mo.disconnect();
      lenis.destroy();
    };
  }, [enabled]);
}
