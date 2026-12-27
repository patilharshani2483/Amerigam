import { useLayoutEffect, type ReactNode } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { restoring, scrollTargetFor } from './ScrollManager';

/**
 * Depth-based route transition: pages rise from slightly behind the screen plane. The old page leaves
 * quickly, the new one settles in; it opens at the top, or where you were when you come back.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const { key } = useLocation();
  const pop = useNavigationType() === 'POP';

  // runs as the new page mounts (after the old one has left), before it is painted
  useLayoutEffect(() => {
    const top = scrollTargetFor(key, pop);
    const jump = () => window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
    jump();
    if (!top) return;
    // the page may still be shorter than where you were (lists and images fill in over a few frames):
    // keep putting it back until it fits, for at most a second, or until you scroll yourself
    restoring.on = true;
    let raf = 0;
    const started = performance.now();
    const stop = () => {
      restoring.on = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('keydown', stop);
    };
    const tick = () => {
      jump();
      if (Math.abs(window.scrollY - top) < 2 || performance.now() - started > 1000) return stop();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('keydown', stop);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (reduce) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: '50% 0%' }}
    >
      {children}
    </motion.div>
  );
}
