import { useEffect } from 'react';

/** Tappable cards, rows and chips that have no press style of their own. */
const TARGETS = [
  '.poster', '.person-card', '.board-card', '.board-row', '.community-tile', '.mail-row', '.notif', '.rank-row',
  '.comp-gallery__item', '.tab-rail__btn', '.ticker__pill', '.chip', '.menu-list > *', '.search-drop li > button',
  '.people-pick button', '.predict__team', '.podium', '.wiki__honours li', '.post__link-card', '.dropdown button',
  '.gender-pick__opt', '.avatar-prompt__opt', '.board-tile', '.post-board__tile', '.notif-more',
].join(',');
const CLICKABLE = 'a, button, [role="button"], label, summary';
const DOWN: KeyframeAnimationOptions = { duration: 130, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' };
const UP: KeyframeAnimationOptions = { duration: 420, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', fill: 'forwards' };

/**
 * Press feedback like a native app: the card under your finger or cursor sinks in slightly while it is
 * held and springs back on release. One delegated listener for the whole app, animating only `scale`
 * on the compositor (the Web Animations layer sits above the scroll-reveal animations and leaves every
 * hover / transition rule alone). A finger that starts scrolling releases the press at once.
 */
export function usePressFx() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let el: HTMLElement | null = null;
    let anim: Animation | null = null;
    let x = 0;
    let y = 0;
    let depth = 1;

    const release = () => {
      if (!el) return;
      const target = el;
      const from = depth;
      el = null;
      anim?.cancel();
      const back = target.animate([{ scale: String(from) }, { scale: '1' }], UP);
      back.onfinish = () => back.cancel();
      anim = null;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const t = e.target as Element | null;
      const card = t?.closest?.<HTMLElement>(TARGETS);
      if (!card || (card as HTMLButtonElement).disabled || card.getAttribute('aria-disabled') === 'true') return;
      // only things you can actually tap: the card itself, or a link / button inside it
      if (!card.matches(CLICKABLE) && !t?.closest(CLICKABLE) && !card.querySelector(':scope > a, :scope > button')) return;
      release();
      el = card;
      x = e.clientX;
      y = e.clientY;
      // big cards sink a little, small chips a little more, so both read the same to the eye
      depth = card.offsetWidth > 220 ? 0.975 : 0.94;
      anim = card.animate([{ scale: '1' }, { scale: String(depth) }], DOWN);
    };
    const onMove = (e: PointerEvent) => {
      if (el && Math.hypot(e.clientX - x, e.clientY - y) > 8) release();
    };
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerup', release, { passive: true });
    document.addEventListener('pointercancel', release, { passive: true });
    window.addEventListener('scroll', release, { passive: true });
    window.addEventListener('blur', release);
    return () => {
      release();
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', release);
      document.removeEventListener('pointercancel', release);
      window.removeEventListener('scroll', release);
      window.removeEventListener('blur', release);
    };
  }, []);
}
