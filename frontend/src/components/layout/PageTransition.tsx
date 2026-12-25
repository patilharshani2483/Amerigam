import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

/** Depth-based route transition: pages rise from slightly behind the screen plane. */
export function PageTransition({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  if (reduce) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
      exit={{ opacity: 0, y: -10, scale: 0.99 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: '50% 0%' }}
    >
      {children}
    </motion.div>
  );
}
