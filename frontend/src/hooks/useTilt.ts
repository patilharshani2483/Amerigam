import { useCallback, useRef, type PointerEvent } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Mouse-following 3D tilt with moving glare. Writes CSS variables only (no React
 * re-render per frame); pair with the `.tilt` class and an optional `.tilt__glare` child.
 */
export function useTilt<T extends HTMLElement>(max = 10) {
  const ref = useRef<T>(null);
  const frame = useRef(0);
  const reduce = useReducedMotion();

  const onPointerMove = useCallback(
    (e: PointerEvent<T>) => {
      if (reduce || e.pointerType === 'touch' || !ref.current) return;
      const el = ref.current;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        el.dataset.active = 'true';
        el.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`);
        el.style.setProperty('--rx', `${(0.5 - py) * max * 2}deg`);
        el.style.setProperty('--gx', `${px * 100}%`);
        el.style.setProperty('--gy', `${py * 100}%`);
        el.style.setProperty('--px', (px - 0.5).toFixed(3));
        el.style.setProperty('--py', (py - 0.5).toFixed(3));
      });
    },
    [max, reduce],
  );

  const onPointerLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.dataset.active = 'false';
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
  }, []);

  return { ref, onPointerMove, onPointerLeave };
}
