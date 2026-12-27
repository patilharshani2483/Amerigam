import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/** left / right: a vertical sidebar stuck to that edge · bottom: the horizontal bar · free: floating where dropped */
export type DockEdge = 'bottom' | 'left' | 'right' | 'free';
export interface DockPlace {
  edge: DockEdge;
  /** centre of the dock as fractions of the viewport (x is only used when free) */
  x: number;
  y: number;
}

const KEY = 'amg_dock_v2';
const HOLD_MS = 320;
const DEFAULT: DockPlace = { edge: 'left', x: 0, y: 0.5 };
const EDGES: DockEdge[] = ['bottom', 'left', 'right', 'free'];

/** a side dock stays in the middle band of the screen: never up at the top */
const SIDE_MIN_Y = 0.3;
const SIDE_MAX_Y = 0.8;
const clampY = (y: number) => Math.min(SIDE_MAX_Y, Math.max(SIDE_MIN_Y, y));

function load(): DockPlace {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (v && EDGES.includes(v.edge) && typeof v.x === 'number' && typeof v.y === 'number') {
      // older saves could float anywhere; now it is only ever a side (round menu) or the bottom bar
      if (v.edge === 'free') return { edge: v.x < 0.5 ? 'left' : 'right', x: 0, y: clampY(v.y) };
      return v.edge === 'bottom' ? v : { ...v, y: clampY(v.y) };
    }
  } catch {
    /* ignore */
  }
  return DEFAULT;
}

type DragState = { id: number; x: number; y: number; timer: number; dragging: boolean; suppress: boolean };

/**
 * The mobile menu can live anywhere. Drag it by its grip (or long-press anywhere on it) and let go:
 * near the left / right edge it docks there as a vertical sidebar (the page makes room for it),
 * at the bottom it becomes the horizontal bar, anywhere else it floats right where it was dropped.
 * The spot is remembered. A plain tap still navigates.
 */
export function useMovableDock() {
  const [place, setPlace] = useState<DockPlace>(load);
  const ref = useRef<HTMLDivElement>(null);
  const s = useRef<DragState | null>(null);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(place));
  }, [place]);

  // let the page make room for a docked sidebar
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.dock = place.edge;
    return () => {
      delete root.dataset.dock;
    };
  }, [place.edge]);

  // keep the dock fully on screen (after a snap, a rotation or a resize)
  const keepInView = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return; // hidden (desktop)
    if (place.edge === 'bottom') return; // the bottom bar is pinned to the screen edge, nothing to nudge
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    let { x, y } = place;
    const m = 8;
    if (r.top < m) y += (m - r.top) / vh;
    else if (r.bottom > vh - m) y -= (r.bottom - (vh - m)) / vh;
    if (place.edge === 'left' || place.edge === 'right') y = clampY(y);
    if (place.edge === 'free') {
      if (r.left < m) x += (m - r.left) / vw;
      else if (r.right > vw - m) x -= (r.right - (vw - m)) / vw;
    }
    if (Math.abs(x - place.x) > 0.001 || Math.abs(y - place.y) > 0.001) setPlace({ ...place, x, y });
  }, [place]);
  useLayoutEffect(keepInView, [keepInView]);
  useEffect(() => {
    window.addEventListener('resize', keepInView);
    return () => window.removeEventListener('resize', keepInView);
  }, [keepInView]);

  const lift = (el: HTMLElement, id: number) => {
    if (!s.current || s.current.id !== id) return;
    s.current.dragging = true;
    el.setPointerCapture?.(id);
    el.classList.add('is-lifted');
    navigator.vibrate?.(12);
  };

  const end = useCallback((e: React.PointerEvent) => {
    const st = s.current;
    const el = ref.current;
    if (!st || st.id !== e.pointerId || !el) return;
    clearTimeout(st.timer);
    if (!st.dragging) {
      s.current = null;
      return;
    }
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // where the finger lets go decides the docking (more natural than the dock's own centre)
    const fx = e.clientX;
    const fy = e.clientY;
    // only two kinds of home: the bottom bar (dropped low on the screen) or a side, as the round menu.
    // It never parks at the top and no longer floats in the middle.
    const edge: DockEdge = fy > vh * 0.72 ? 'bottom' : fx < vw / 2 ? 'left' : 'right';
    // FLIP: glide from the drop point into the final spot
    el.style.transform = '';
    el.classList.remove('is-lifted');
    flushSync(() => setPlace({ edge, x: cx / vw, y: edge === 'bottom' ? cy / vh : clampY(cy / vh) }));
    const after = el.getBoundingClientRect();
    const dx = cx - (after.left + after.width / 2);
    const dy = cy - (after.top + after.height / 2);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && Math.hypot(dx, dy) > 2) {
      el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(0.94)` }, { transform: 'none' }], {
        duration: 420,
        easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
      });
    }
    st.dragging = false;
    st.suppress = true; // swallow the click that follows the drag
    setTimeout(() => (s.current = null), 0);
  }, []);

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const el = ref.current;
      if (!el) return;
      const id = e.pointerId;
      // the grip moves the dock straight away; anywhere else needs a short hold (so taps still navigate)
      const onGrip = !!(e.target as HTMLElement).closest('.tabbar__grip');
      const timer = onGrip ? 0 : window.setTimeout(() => lift(el, id), HOLD_MS);
      s.current = { id, x: e.clientX, y: e.clientY, timer, dragging: false, suppress: false };
      if (onGrip) lift(el, id);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const st = s.current;
      const el = ref.current;
      if (!st || st.id !== e.pointerId || !el) return;
      const dx = e.clientX - st.x;
      const dy = e.clientY - st.y;
      if (!st.dragging) {
        // moved before the hold finished: a tap or a scroll, not a drag
        if (Math.hypot(dx, dy) > 8) {
          clearTimeout(st.timer);
          s.current = null;
        }
        return;
      }
      e.preventDefault();
      el.style.transform = `translate(${dx}px, ${dy}px) scale(1.04)`;
    },
    onPointerUp: end,
    onPointerCancel: end,
    onClickCapture: (e: React.MouseEvent) => {
      if (s.current?.suppress) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    // links would otherwise start the browser's own drag-and-drop and cancel ours
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
  };

  const style = { ['--dock-x' as string]: `${place.x * 100}%`, ['--dock-y' as string]: `${place.y * 100}%` };
  return { ref, place, handlers, style };
}
