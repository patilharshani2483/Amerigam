import { useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';
import { compact } from '../../utils/format';

/** Counts up from 0 when scrolled into view. */
export function AnimatedCounter({ value, suffix = '', format = 'plain' }: { value: number; suffix?: string; format?: 'plain' | 'compact' }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const fmt = (n: number) => (format === 'compact' ? compact(Math.round(n)) : Math.round(n).toLocaleString('en')) + suffix;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!inView || reduce) {
      el.textContent = fmt(value);
      return;
    }
    const controls = animate(0, value, { duration: 1.2, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => (el.textContent = fmt(v)) });
    return () => controls.stop();
  }, [inView, value]); // eslint-disable-line react-hooks/exhaustive-deps

  return <span ref={ref}>{fmt(value)}</span>;
}
