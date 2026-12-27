import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { Headline } from '../../types';
import { SmartImage } from '../common/SmartImage';
import { Icon } from '../common/Icon';
import { cx } from '../../utils/format';

/**
 * Home headline experience (screens "Home Page with Headline" 1–3 → "Home Page with Post").
 *
 * At rest: a deck of headline cards that swaps on its own, like the JioHotstar "For You" hero:
 * the active indicator fills like a progress bar and, when full, the front card slides straight
 * out to the left while the card behind grows into its place. Swipe follows the
 * finger; arrows / dots jump. Auto-play pauses on hover, touch, scroll and in hidden tabs.
 * On scroll: every card flies from its stack position to its slot in the horizontal ticker
 * under the header, shrinking into a pill. When the morph completes (progress = 1) the morph
 * layer hides and the real sticky <HeadlineTicker> (same geometry) takes over, so the swap
 * is seamless. The morph is computed imperatively per animation frame (no React re-render
 * while scrolling) and uses GPU-friendly transforms.
 */

export const HEADER_H = 72;
export const TICKER_GAP = 6;
export const PAD = 13;

export interface StageGeometry {
  pillW: number;
  pillH: number;
  /** Height of the ticker row in the sticky header (pill + padding). */
  tickerH: number;
}

/** Slim headline pills, as in "Home Page with Post" (bigger on the desktop column). */
export function tickerGeometry(colW: number): StageGeometry {
  if (colW >= 700) {
    const pillH = 56;
    return { pillW: Math.round(Math.min(240, (colW - PAD * 2 - TICKER_GAP * 2) / 3.05)), pillH, tickerH: pillH + 16 };
  }
  const pillW = Math.round(Math.min(180, Math.max(120, (colW - PAD * 2 - TICKER_GAP * 2) / 2.65)));
  const pillH = colW >= 600 ? 48 : 42;
  return { pillW, pillH, tickerH: pillH + 16 };
}

/** Headline card shape from the mockups (almost square, 44px corners). */
const CARD_RATIO = 1.37; // portrait poster card (updated Home mockup)

interface Props {
  headlines: Headline[];
  onOpen: (h: Headline) => void;
  onToggleSave: (h: Headline) => void;
  /** Reports morph progress 0..1 so the page can show the ticker / fade the feed. */
  onProgress: (p: number) => void;
  /** Reports the headline in front, e.g. to tint the page with its colours. */
  onFrontChange?: (h: Headline) => void;
}

interface Dims {
  colLeft: number;
  colW: number;
  vh: number;
  cardW: number;
  cardH: number;
  left0: number;
  top0: number;
  distance: number;
  spacer: number;
  geo: StageGeometry;
  /** Where the dots/hint sit: under the card, or beside it on short (landscape) screens. */
  chromeX: number;
  chromeY: number;
  short: boolean;
  /** Top of the feed (the spacer's bottom edge) in page coordinates. */
  feedTopDoc: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
/** How long each headline stays in front before auto-swapping. */
export const AUTO_MS = 4500;

export function HeadlineStage({ headlines, onOpen, onToggleSave, onProgress, onFrontChange }: Props) {
  const reduce = useReducedMotion();
  const spacerRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chromeRef = useRef<HTMLDivElement>(null);
  const dimsRef = useRef<Dims | null>(null);
  const progressRef = useRef(0);
  const [front, setFront] = useState(0);
  // sound: clips start muted (browsers only allow muted autoplay); the speaker button turns sound on
  const [muted, setMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
    if (!muted)
      void v.play().catch(() => {
        // the browser refused sound: stay muted and keep the clip running
        v.muted = true;
        setMuted(true);
        void v.play().catch(() => {});
      });
  }, [muted, front]);
  useEffect(() => {
    const h = headlines[front];
    if (h) onFrontChange?.(h);
  }, [front, headlines, onFrontChange]);
  const frontRef = useRef(0);
  const [spacer, setSpacer] = useState(560);
  const [interactive, setInteractive] = useState(true);
  const interactiveRef = useRef(true);
  const lastProgress = useRef(-1);
  const drag = useRef<{ x: number; id: number; dx: number; t: number; vx: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const [tabHidden, setTabHidden] = useState(false);
  const n = headlines.length;

  const measure = useCallback(() => {
    const el = spacerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const colW = rect.width;
    const vh = window.innerHeight;
    const geo = tickerGeometry(colW);
    const headerTotal = HEADER_H + geo.tickerH;
    const avail = colW - PAD * 2 - 34; // room for the peeking cards on the right
    // Short screens (phones in landscape): a wide card tucked under the header, dots beside it.
    const short = vh < 500 && colW > vh;
    let cardW: number, cardH: number, top0: number, chromeX: number, chromeY: number;
    let left0 = PAD;
    if (short) {
      top0 = HEADER_H + 10;
      cardH = Math.max(170, vh - top0 - 92);
      cardW = Math.min(avail - 190, cardH * 1.4, 520);
      chromeX = PAD + cardW + 60;
      chromeY = top0 + cardH / 2 - 40;
    } else {
      cardW = Math.min(avail, 440);
      cardH = cardW * CARD_RATIO;
      const maxH = Math.max(260, vh - headerTotal - 140);
      if (cardH > maxH) {
        // short screens: shrink the whole card, keeping its shape
        cardH = maxH;
        cardW = cardH / CARD_RATIO;
      }
      top0 = headerTotal + Math.max(24, (vh - headerTotal - cardH - 90) * 0.3);
      // when the card is held back by the screen height, centre the deck (card + its two 15px peeks)
      // in the column so it lines up with the dots under it instead of hugging the left edge
      left0 = Math.max(PAD, Math.round((colW - (cardW + 30)) / 2));
      chromeX = PAD;
      chromeY = top0 + cardH + 14;
    }
    const spacerH = Math.max(top0 + cardH + 38 - headerTotal, short ? vh - headerTotal : 0);
    dimsRef.current = {
      colLeft: rect.left,
      colW,
      vh,
      cardW,
      cardH,
      left0,
      top0,
      distance: Math.max(260, spacerH - 16),
      spacer: spacerH,
      geo,
      chromeX,
      chromeY,
      short,
      feedTopDoc: rect.top + window.scrollY + spacerH,
    };
    setSpacer(spacerH);
  }, []);

  const render = useCallback(() => {
    const d = dimsRef.current;
    const layer = layerRef.current;
    if (!d || !layer) return;
    const linear = Math.min(1, Math.max(0, window.scrollY / d.distance));
    // Reduced motion: no in-between frames. Snap straight from stack to ticker.
    const raw = reduce ? (linear >= 0.5 ? 1 : 0) : linear;
    const p = ease(raw);
    progressRef.current = raw;
    layer.style.left = `${d.colLeft}px`;
    layer.style.width = `${d.colW}px`;
    layer.style.visibility = raw >= 1 ? 'hidden' : 'visible';
    layer.dataset.idle = raw < 0.02 ? 'true' : 'false';

    // Keep the deck attached to the feed: the eased morph alone would rush the cards up much faster
    // than the page scrolls, leaving a wide empty band above the posts. The front card's bottom may
    // lead the feed's top by at most the gap it had at rest, shrinking to exactly the gap the ticker
    // has, so the deck still lands on the ticker at progress 1.
    const feedTop = d.feedTopDoc - window.scrollY;
    const gap0 = d.feedTopDoc - (d.top0 + d.cardH);
    const gapEnd = d.feedTopDoc - d.distance - (HEADER_H + 8 + d.geo.pillH);
    const gap = lerp(gap0, gapEnd, raw);
    const frontBottom = lerp(d.top0, HEADER_H + 8, p) + lerp(d.cardH, d.geo.pillH, p);
    const lift = raw > 0 && raw < 1 ? Math.max(0, feedTop - gap - frontBottom) : 0;

    cardRefs.current.forEach((el, i) => {
      if (!el) return;
      const depth = (i - frontRef.current + n) % n; // 0 = front
      // the card sliding out keeps its full-size front slot (on top) until it has left
      const leaving = raw < 0.02 && el.dataset.swap === 'out';
      const visibleDepth = leaving ? 0 : Math.min(depth, 2);
      // stack (rest) state — streaming-app deck: cards behind are a little smaller, vertically
      // centred and peek out as two clean strips on the right (15px each), dimmed with depth.
      const sScale = 1 - visibleDepth * 0.07;
      const sx = d.left0 + d.cardW * (1 - sScale) + visibleDepth * 15;
      const sy = d.top0 + (d.cardH * (1 - sScale)) / 2;
      const sRot = 0;
      // ticker (target) state
      const tx = PAD + i * (d.geo.pillW + TICKER_GAP);
      const ty = HEADER_H + 8;
      const w = lerp(d.cardW, d.geo.pillW, p);
      const h = lerp(d.cardH, d.geo.pillH, p);
      const x = lerp(sx, tx, p);
      const y = lerp(sy, ty, p) + lift;
      const scale = lerp(sScale, 1, p);
      const rot = lerp(sRot, 0, p);
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.borderRadius = `${lerp(26, 18, p)}px`;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) perspective(1100px) rotateY(${rot}deg) scale(${scale})`;
      el.style.zIndex = String(raw > 0.02 ? n - i : el.dataset.swap === 'out' ? n + 1 : n - depth);
      el.style.opacity = depth > 2 && raw < 0.3 && !leaving ? '0' : '1';
      el.style.setProperty('--dim', String(raw < 0.02 ? visibleDepth * 0.28 : 0));
    });

    if (chromeRef.current) {
      chromeRef.current.style.opacity = String(Math.max(0, 1 - raw * 4));
      chromeRef.current.style.transform = `translate3d(${d.chromeX}px, ${d.chromeY - raw * 60 + lift}px, 0)`;
      chromeRef.current.dataset.side = d.short ? 'true' : 'false';
    }
    // tell the page / flip interactivity only when something changes (not on every scroll frame)
    if (raw !== lastProgress.current) {
      lastProgress.current = raw;
      onProgress(raw);
    }
    const nowInteractive = raw < 0.02;
    if (nowInteractive !== interactiveRef.current) {
      interactiveRef.current = nowInteractive;
      setInteractive(nowInteractive);
    }
  }, [n, onProgress, reduce]);

  useLayoutEffect(() => {
    measure();
    render();
  }, [measure, render, headlines]);

  useEffect(() => {
    let frame = 0;
    // The morph follows the scroll position exactly and never moves the page itself:
    // the page stays where the user leaves it, and scrolling back up reverses the morph.
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    };
    const onResize = () => {
      measure();
      render();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    const ro = new ResizeObserver(onResize);
    if (spacerRef.current) ro.observe(spacerRef.current);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
    };
  }, [measure, render]);

  const go = useCallback(
    (next: number, dir: 1 | -1 = 1) => {
      const v = ((next % n) + n) % n;
      const prev = frontRef.current;
      if (v === prev) return;
      // Swap choreography (skipped for reduced motion): forward → the old front card
      // slides off to the left, then re-enters at the back of the stack; backward → the
      // new front card sweeps in from the left.
      if (!reduce && progressRef.current < 0.02) {
        const el = dir === 1 ? cardRefs.current[prev] : cardRefs.current[v];
        if (el) {
          if (dir === -1) el.style.translate = '';
          el.dataset.swap = dir === 1 ? 'out' : 'come';
        }
      }
      frontRef.current = v;
      setFront(v);
      requestAnimationFrame(render);
    },
    [n, render, reduce],
  );

  const onSwapEnd = useCallback(
    (e: React.AnimationEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      if (e.target !== el) return;
      if (el.dataset.swap === 'out') {
        el.style.translate = '';
        el.style.rotate = '';
        el.dataset.swap = 'back';
        render();
      } else delete el.dataset.swap;
    },
    [render],
  );

  useEffect(() => {
    const onVis = () => setTabHidden(document.visibilityState !== 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Auto-play is driven by the active indicator's fill animation (CSS, AUTO_MS long):
  // when it completes we advance. Pausing the animation pauses the carousel.
  const autoplay = !reduce && n > 1;
  const halted = paused || !interactive || tabHidden;

  if (n === 0) return null;

  return (
    <>
      <div ref={spacerRef} className="stage-spacer" style={{ height: spacer }} aria-hidden />
      <div
        ref={layerRef}
        className={cx('stage-layer', !interactive && 'is-morphing', halted && 'is-paused')}
        style={{ ['--auto-ms' as string]: `${AUTO_MS}ms` }}
        role="region"
        aria-roledescription="carousel"
        aria-label="Headlines"
        // pause for a real mouse hover or keyboard focus only: on phones a tap fires a fake
        // mouseenter (with no mouseleave) and leaves focus on the button, which froze the deck
        onMouseEnter={() => canHover && setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={(e) => (e.target as HTMLElement).matches(':focus-visible') && setPaused(true)}
        onBlur={() => setPaused(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(front + 1, 1);
          if (e.key === 'ArrowLeft') go(front - 1, -1);
        }}
      >
        {headlines.map((h, i) => {
          const isFront = i === front;
          return (
            <div
              key={h.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className={cx('stage-card', isFront && 'is-front')}
              aria-hidden={!isFront}
              onAnimationEnd={onSwapEnd}
              onPointerDown={(e) => {
                if (!isFront || !interactive) return;
                drag.current = { x: e.clientX, id: e.pointerId, dx: 0, t: e.timeStamp, vx: 0 };
                setPaused(true);
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || d.id !== e.pointerId || reduce) return;
                const dx = e.clientX - d.x;
                // finger speed (px/ms), smoothed, so a quick flick counts as a swipe
                const dt = Math.max(1, e.timeStamp - d.t);
                d.vx = d.vx * 0.3 + ((dx - d.dx) / dt) * 0.7;
                d.t = e.timeStamp;
                d.dx = dx;
                // the card follows the finger (rubber-banded), composing with the inline transform
                const el = e.currentTarget;
                el.dataset.dragging = 'true';
                el.style.translate = `${d.dx * 0.85}px 0`;
                el.style.rotate = `${d.dx * 0.02}deg`;
              }}
              onPointerUp={(e) => {
                const start = drag.current;
                drag.current = null;
                const el = e.currentTarget;
                delete el.dataset.dragging;
                if (e.pointerType !== 'mouse') setPaused(false);
                const settle = () => {
                  el.style.translate = '';
                  el.style.rotate = '';
                };
                if (!start || !interactive) return settle();
                const dx = e.clientX - start.x;
                // far enough, or a quick flick (iOS-style): either way the card carries on from the finger
                const flick = Math.abs(start.vx) > 0.35 && Math.abs(dx) > 18;
                if (dx < -50 || (flick && start.vx < 0)) go(front + 1, 1);
                else if (dx > 50 || (flick && start.vx > 0)) {
                  settle();
                  go(front - 1, -1);
                } else settle();
              }}
              onPointerCancel={(e) => {
                drag.current = null;
                const el = e.currentTarget;
                delete el.dataset.dragging;
                el.style.translate = '';
                el.style.rotate = '';
                setPaused(false);
              }}
              onClick={() => !interactive && onOpen(h)}
            >
              <SmartImage src={h.imageUrl} alt={h.title} eager={i < 2} className="stage-card__img" />
              {/* living hero: the front card plays its clip muted on loop over the poster */}
              {isFront && h.mediaUrl && !reduce && /\.(mp4|webm)$/i.test(h.mediaUrl) && (
                <video
                  key={h.mediaUrl}
                  ref={videoRef}
                  className="stage-card__video"
                  src={h.mediaUrl}
                  poster={h.imageUrl ?? undefined}
                  muted
                  loop
                  autoPlay
                  playsInline
                  preload="auto"
                  aria-hidden
                  onPlaying={(e) => e.currentTarget.classList.add('is-playing')}
                />
              )}
              <div className="stage-card__shade" />
              {/* title + one line, fading in once the clip covers the poster */}
              {isFront && (
                <div className="stage-card__info" aria-hidden>
                  <b className="stage-card__title">{h.title}</b>
                  {h.subtitle && <span className="stage-card__sub">{h.subtitle}</span>}
                </div>
              )}
              {isFront && (
                <div className="stage-card__controls">
                  <button className="stage-card__watch" onClick={() => onOpen(h)} tabIndex={interactive ? 0 : -1}>
                    <span className="stage-card__play" aria-hidden>
                      <Icon name="play" size={14} />
                    </span>
                    Watch Now
                  </button>
                  {h.mediaUrl && !reduce && (
                    <button
                      className={cx('stage-card__sound', !muted && 'is-on')}
                      onClick={() => setMuted((m) => !m)}
                      aria-label={muted ? 'Turn sound on' : 'Mute'}
                      aria-pressed={!muted}
                      tabIndex={interactive ? 0 : -1}
                    >
                      <Icon name={muted ? 'volume-off' : 'volume'} size={20} stroke={1.7} />
                      <span className="stage-card__eq" aria-hidden>
                        <i />
                        <i />
                        <i />
                      </span>
                    </button>
                  )}
                  <button
                    className={cx('stage-card__save', h.saved && 'is-on')}
                    onClick={() => onToggleSave(h)}
                    aria-label={h.saved ? 'Remove bookmark' : 'Bookmark headline'}
                    aria-pressed={!!h.saved}
                    tabIndex={interactive ? 0 : -1}
                  >
                    <Icon name={h.saved ? 'bookmark-fill' : 'bookmark'} size={22} stroke={1.6} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
        <div ref={chromeRef} className="stage-chrome">
          <div className="stage-dots" role="tablist" aria-label="Choose headline">
            {headlines.map((h, i) => (
              <button
                key={i === front ? `${h.id}-on-${front}` : h.id}
                role="tab"
                aria-selected={i === front}
                aria-label={`Headline ${i + 1}: ${h.title}`}
                className={cx(i === front && 'is-active', i === front && autoplay && 'is-auto')}
                onClick={() => go(i, i > front ? 1 : -1)}
                onAnimationEnd={(e) => {
                  // the progress fill completed → next headline
                  if (e.animationName === 'stage-dot-fill' && i === frontRef.current) go(i + 1, 1);
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
