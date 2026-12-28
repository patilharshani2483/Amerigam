import { useEffect } from 'react';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Profile: as you scroll, the four stats around the hero fly into their places on the red
 * stats pill (and back out when you scroll up). Scroll-linked, transform/opacity only.
 * The stage clips its contents, so the travelling copies live in a fixed layer on <body>.
 */
export function useStatsMorph(enabled: boolean, key: string) {
  useEffect(() => {
    if (!enabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = [...document.querySelectorAll<HTMLElement>('.pstage__stat')];
    const to = [...document.querySelectorAll<HTMLElement>('.stats-pill__item')];
    const pill = document.querySelector<HTMLElement>('.stats-pill');
    const grid = document.querySelector<HTMLElement>('.profile__grid');
    if (from.length !== 4 || to.length !== 4 || !pill || !grid) return;

    const layer = document.createElement('div');
    layer.className = 'stats-morph';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    let ghosts: HTMLElement[] = [];
    let raf = 0;

    const makeGhosts = () => {
      ghosts = from.map((el) => {
        const g = el.cloneNode(true) as HTMLElement;
        g.removeAttribute('href');
        g.removeAttribute('title');
        g.className = `${el.className} stats-morph__ghost`;
        layer.appendChild(g);
        return g;
      });
    };
    const clearGhosts = () => {
      layer.replaceChildren();
      ghosts = [];
    };
    const show = (stage: boolean, pillOpacity: number) => {
      for (const el of from) el.style.visibility = stage ? '' : 'hidden';
      for (const el of to) el.style.opacity = pillOpacity >= 1 ? '' : String(pillOpacity);
    };

    const frame = () => {
      raf = 0;
      const stickyTop = parseFloat(getComputedStyle(pill).top) || 0;
      const gridDocTop = grid.getBoundingClientRect().top + window.scrollY;
      // short profiles may not scroll far enough for the pill to stick: finish at the bottom instead
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const span = Math.max(1, Math.min(gridDocTop - stickyTop, maxScroll));
      const p = ease(clamp01(window.scrollY / span));

      if (p <= 0) {
        clearGhosts();
        show(true, 0);
        return;
      }
      if (p >= 1) {
        clearGhosts();
        show(false, 1);
        return;
      }
      if (!ghosts.length) makeGhosts();
      // read everything first, then write (no layout thrash)
      const src = from.map((el) => el.getBoundingClientRect());
      const dst = to.map((el) => el.getBoundingClientRect());
      const fade = clamp01((p - 0.82) / 0.18); // last stretch: copies hand over to the pill
      show(false, fade);
      ghosts.forEach((g, i) => {
        const s = src[i];
        const d = dst[i];
        const scale = lerp(1, Math.min(1, d.height / Math.max(1, s.height)), p);
        const cx = lerp(s.left + s.width / 2, d.left + d.width / 2, p);
        const cy = lerp(s.top + s.height / 2, d.top + d.height / 2, p);
        g.style.width = `${s.width}px`;
        g.style.height = `${s.height}px`;
        g.style.transform = `translate3d(${cx - s.width / 2}px, ${cy - s.height / 2}px, 0) scale(${scale})`;
        g.style.opacity = String(1 - fade);
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    frame();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      layer.remove();
      show(true, 1);
    };
  }, [enabled, key]);
}
