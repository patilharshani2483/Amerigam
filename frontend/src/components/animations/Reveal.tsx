import { motion, useReducedMotion, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';

const item: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.985 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

/**
 * Entrance animation for content further down the page. It starts while the element is still
 * a quarter-screen below the fold, so content is already in place by the time it scrolls into
 * view: scrolling never shows empty space or a late fade-in.
 */
const VIEWPORT = { once: true, margin: '0px 0px 25% 0px' } as const;

export function Reveal({ children, delay = 0, className, as = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'section' | 'article' }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  if (reduce) return <M className={className}>{children}</M>;
  return (
    <M className={className} variants={item} initial="hidden" whileInView="show" viewport={VIEWPORT} transition={{ delay }}>
      {children}
    </M>
  );
}

/** Staggers direct <Reveal as="…"> children (or any motion child using the `item` variants). */
export function Stagger({ children, className, gap = 0.04, as = 'div' }: { children: ReactNode; className?: string; gap?: number; as?: 'div' | 'ul' | 'section' }) {
  const M = motion[as];
  return (
    <M className={className} initial="hidden" whileInView="show" viewport={VIEWPORT} variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}>
      {children}
    </M>
  );
}

export const staggerItem = item;
