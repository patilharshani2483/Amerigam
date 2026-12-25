import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { Headline } from '../../types';
import { SmartImage } from '../common/SmartImage';
import { cx } from '../../utils/format';
import { PAD, TICKER_GAP, tickerGeometry } from './HeadlineStage';

/**
 * Sticky horizontal headline ticker shown under the header once the stage has morphed.
 * Geometry matches the stage's target slots. Once docked it keeps the headlines moving as a
 * seamless loop (paused on hover / focus, off for reduced motion): the set is repeated until
 * it covers the column twice, and spacing lives in each pill's margin so -50% loops exactly.
 */
export function HeadlineTicker({ headlines, visible, onOpen }: { headlines: Headline[]; visible: boolean; onOpen: (h: Headline) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [colW, setColW] = useState(400);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setColW(el.clientWidth));
    ro.observe(el);
    setColW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const { pillW, pillH, tickerH } = tickerGeometry(colW);
  // The sticky header reserves exactly one ticker row.
  useLayoutEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--ticker-h', `${tickerH}px`);
    return () => {
      root.removeProperty('--ticker-h');
    };
  }, [tickerH]);
  const setW = headlines.length * (pillW + TICKER_GAP);
  const marquee = !reduce && headlines.length > 1;
  const reps = marquee ? Math.max(1, Math.ceil(colW / Math.max(1, setW))) : 1;
  const half = Array.from({ length: reps }, () => headlines).flat();
  const items = marquee ? [...half, ...half] : headlines;

  return (
    <div ref={ref} className={cx('ticker', visible && 'is-visible')} style={{ paddingLeft: PAD }} aria-hidden={!visible}>
      <motion.div
        className={cx('ticker__track', marquee && visible && 'is-marquee')}
        style={{ ['--marquee-dur' as string]: `${(half.length * (pillW + TICKER_GAP)) / 38}s` }}
        initial={false}
        animate={{ opacity: visible ? 1 : 0 }}
        transition={{ duration: 0.2 }}
      >
        {items.map((h, i) => (
          <button
            key={`${h.id}-${i}`}
            className="ticker__pill"
            style={{ width: pillW, height: pillH, marginRight: TICKER_GAP }}
            onClick={(e) => {
              // tap / click: don't leave focus on the pill, or the strip would stay paused (keyboard keeps it)
              if (e.detail > 0) e.currentTarget.blur();
              onOpen(h);
            }}
            tabIndex={visible && i < headlines.length ? 0 : -1}
            aria-hidden={i >= headlines.length || undefined}
            aria-label={`Headline: ${h.title}`}
          >
            <SmartImage src={h.imageUrl} alt="" />
            <span className="ticker__label">{h.title}</span>
          </button>
        ))}
      </motion.div>
    </div>
  );
}
