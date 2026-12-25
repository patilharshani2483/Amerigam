import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Competition } from '../../types';
import { SmartImage } from '../common/SmartImage';
import { cx } from '../../utils/format';

const AUTO_MS = 4000;

/**
 * Featured competitions as a 3D cover flow (Apple Music / streaming-hero style).
 * Cards sit on a curved arc: offset from the centre → slide out, rotate on Y, push back in Z.
 * A blurred copy of the active poster lights the stage behind. Auto-rotates (paused on
 * hover / touch / hidden tab, off for reduced motion); swipe, arrows or click a side card to move,
 * click the centre card to open it.
 */
export function CoverFlow({ items }: { items: Competition[] }) {
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const n = items.length;

  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);

  useEffect(() => {
    if (reduce || paused || n < 2) return;
    const t = window.setInterval(() => document.visibilityState === 'visible' && setActive((a) => (a + 1) % n), AUTO_MS);
    return () => window.clearInterval(t);
  }, [reduce, paused, n]);

  if (n === 0) return null;
  const cur = items[active];

  return (
    <section
      className="coverflow"
      aria-roledescription="carousel"
      aria-label="Featured competitions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(active + 1);
        if (e.key === 'ArrowLeft') go(active - 1);
      }}
    >

      <div
        className="coverflow__stage"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, moved: false };
          setPaused(true);
        }}
        onPointerMove={(e) => {
          if (drag.current && Math.abs(e.clientX - drag.current.x) > 8) drag.current.moved = true;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (e.pointerType !== 'mouse') setPaused(false);
          if (!d) return;
          const dx = e.clientX - d.x;
          if (dx < -40) go(active + 1);
          else if (dx > 40) go(active - 1);
        }}
      >
        {items.map((c, i) => {
          // shortest signed distance around the loop
          let off = i - active;
          if (off > n / 2) off -= n;
          if (off < -n / 2) off += n;
          const abs = Math.abs(off);
          const hidden = abs > 3;
          return (
            <button
              key={c.id}
              className={cx('coverflow__card', off === 0 && 'is-active')}
              style={{
                transform: `translateX(calc(-50% + ${off * 58}%)) translateZ(${-abs * 150}px) rotateY(${Math.max(-60, Math.min(60, -off * 48))}deg) scale(${off === 0 ? 1 : 0.92})`,
                zIndex: 10 - abs,
                opacity: hidden ? 0 : abs === 3 ? 0.35 : 1,
                pointerEvents: hidden ? 'none' : undefined,
              }}
              tabIndex={off === 0 ? 0 : -1}
              aria-label={off === 0 ? `Open ${c.title}` : `Show ${c.title}`}
              aria-current={off === 0 || undefined}
              onClick={() => {
                if (drag.current?.moved) return;
                if (off === 0) navigate(`/competitions/${c.slug}`);
                else go(i);
              }}
            >
              <SmartImage src={c.posterUrl} alt={c.title} eager={abs <= 1} />
              <span className="coverflow__shine" aria-hidden />
            </button>
          );
        })}
      </div>

      <div className="coverflow__meta" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={cur.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <span className="coverflow__cat">{cur.category}</span>
            <strong className="coverflow__title">{cur.title}</strong>
            <span className="coverflow__date t-xs t-faint">
              {new Date(cur.startsAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · {cur.venue}
            </span>
          </motion.div>
        </AnimatePresence>
        <div className="coverflow__dots" role="tablist" aria-label="Choose featured competition">
          {items.map((c, i) => (
            <button key={c.id} role="tab" aria-selected={i === active} aria-label={c.title} className={cx(i === active && 'is-active')} onClick={() => go(i)} />
          ))}
        </div>
      </div>
    </section>
  );
}
