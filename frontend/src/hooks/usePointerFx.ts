import { useEffect } from 'react';

/** Elements that light up and tilt under the cursor without their own handlers. */
const TARGETS = '.post__media, [data-fx]';
const MAX_TILT = 5; // degrees: enough for depth, never wobbly

/**
 * One delegated listener for cursor-based image lighting. The image under the mouse gets CSS variables
 * --gx/--gy (pointer position, %), --px/--py (-0.5…0.5) and --rx/--ry (tilt), plus data-active, which
 * the stylesheet turns into a 3D tilt, a moving light, a parallax zoom and a glowing edge. Writes only
 * CSS variables (no React renders), at most once per frame; mouse and pen only, and nothing at all when
 * the user prefers reduced motion.
 */
export function usePointerFx() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let current: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const reset = (el: HTMLElement) => {
      el.dataset.active = 'false';
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--px', '0');
      el.style.setProperty('--py', '0');
    };
    const paint = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(TARGETS) ?? null;
      if (current && current !== el) reset(current);
      current = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      el.dataset.active = 'true';
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--px', (px - 0.5).toFixed(3));
      el.style.setProperty('--py', (py - 0.5).toFixed(3));
      el.style.setProperty('--ry', `${((px - 0.5) * MAX_TILT * 2).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${((0.5 - py) * MAX_TILT * 2).toFixed(2)}deg`);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      last = e;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget && current) {
        reset(current);
        current = null;
      }
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
    };
  }, []);
}
