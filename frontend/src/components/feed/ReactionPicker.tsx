import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import { postApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Post, ReactionType } from '../../types';
import { useToast } from '../../context/ToastContext';
import { Icon } from '../common/Icon';
import { compact, cx } from '../../utils/format';

/** The reactions offered on a post, in picker order. */
export const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: 'love', emoji: '❤️', label: 'Love' },
  { type: 'inspiring', emoji: '💡', label: 'Inspiring' },
  { type: 'educational', emoji: '📚', label: 'Educational' },
  { type: 'fire', emoji: '🔥', label: 'Fire' },
  { type: 'applause', emoji: '👏', label: 'Applause' },
  { type: 'funny', emoji: '😂', label: 'Funny' },
];
const byType = Object.fromEntries(REACTIONS.map((r) => [r.type, r]));

type State = { mine: ReactionType | null; counts: Record<string, number> };

/**
 * Reactions: a tap gives 🔥 straight away (or takes your reaction back); press and hold (~0.45s) opens
 * the WhatsApp-style row of emoji to pick another (one per person, picking it again removes it). The button then shows your emoji, and the most
 * used emoji with the total sit beside it. Every change is saved on the server first-hand.
 */
export function ReactionPicker({ post, requireUser }: { post: Post; requireUser: () => boolean }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<State>({ mine: post.viewer.reaction ?? null, counts: post.reactions ?? {} });
  const wrap = useRef<HTMLDivElement>(null);
  // press-and-hold opens the picker; the click that follows the hold must not also react
  const hold = useRef<{ timer: number; fired: boolean } | null>(null);
  const openPicker = () => {
    if (hold.current) {
      window.clearTimeout(hold.current.timer);
      hold.current.fired = true;
    }
    if (requireUser()) setOpen(true);
    navigator.vibrate?.(12);
  };
  const startHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    // keep the pointer on the button for the whole press, so a small wobble can't cancel the hold
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* not supported: the hold still works without it */
    }
    if (hold.current) window.clearTimeout(hold.current.timer);
    const h = { fired: false, timer: 0 };
    h.timer = window.setTimeout(openPicker, 350);
    hold.current = h;
  };
  const endHold = () => {
    if (hold.current && !hold.current.fired) window.clearTimeout(hold.current.timer);
  };
  const onTap = () => {
    const h = hold.current;
    hold.current = null;
    if (h?.fired) return; // that press opened the picker
    if (!requireUser()) return;
    window.clearTimeout(hover.current); // a tap is a decision: don't pop the row open afterwards
    setOpen(false);
    mut.mutate(state.mine ? null : 'fire'); // tap: 🔥, or take your reaction back
  };

  // desktop: resting the mouse on the button opens the row too (and it closes once the mouse leaves)
  const hover = useRef(0);
  const onEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(hover.current);
    hover.current = window.setTimeout(() => setOpen(true), 550);
  };
  const onLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    window.clearTimeout(hover.current);
    hover.current = window.setTimeout(() => setOpen(false), 380);
  };
  useEffect(() => () => window.clearTimeout(hover.current), []);

  // live updates pushed over the socket land in the post; follow them unless a request is in flight
  useEffect(() => setState((s) => ({ ...s, counts: post.reactions ?? {} })), [post.reactions]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const mut = useMutation({
    mutationFn: (type: ReactionType | null) => postApi.react(post.id, type),
    onMutate: (type) => {
      const prev = state;
      setState((s) => {
        const counts = { ...s.counts };
        if (s.mine) counts[s.mine] = Math.max(0, (counts[s.mine] ?? 1) - 1);
        const next = !type || s.mine === type ? null : type;
        if (next) counts[next] = (counts[next] ?? 0) + 1;
        return { mine: next, counts };
      });
      return { prev };
    },
    onSuccess: (r) => setState({ mine: r.reaction, counts: r.reactions }),
    onError: (e, _t, ctx) => {
      if (ctx) setState(ctx.prev);
      toast.show(e instanceof ApiError ? e.message : 'Could not save your reaction', 'error');
    },
  });

  const pick = (type: ReactionType) => {
    setOpen(false);
    mut.mutate(type);
  };

  const total = Object.values(state.counts).reduce((a, b) => a + b, 0);
  const top = Object.entries(state.counts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([t]) => byType[t]?.emoji)
    .filter(Boolean);
  const mine = state.mine ? byType[state.mine] : null;
  // your own emoji is already on the button: beside it show only the others' emoji and the total
  const others = top.filter((e) => e !== mine?.emoji);

  return (
    <div className="react" ref={wrap} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <button
        type="button"
        className={cx('icon-btn icon-btn--sm react__btn', mine && 'is-on')}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={mine ? `Your reaction: ${mine.label}. Tap to remove, hold for more` : 'React with fire. Hold for more reactions'}
        title={mine ? `${mine.label} · hold for more` : 'Fire · hold for more'}
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onContextMenu={(e) => {
          // a long-press on touch screens (and a right-click) also opens the picker
          e.preventDefault();
          openPicker();
        }}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          // keyboard: Alt+Enter / Shift+Enter opens the picker
          if ((e.altKey || e.shiftKey) && e.key === 'Enter') {
            e.preventDefault();
            if (requireUser()) setOpen(true);
          }
        }}
        onClick={onTap}
      >
        {mine ? (
          <motion.span key={mine.type} className="react__mine" initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 520, damping: 14 }}>
            {mine.emoji}
          </motion.span>
        ) : (
          <Icon name="flame" size={20} />
        )}
      </button>
      {total > 0 && (
        <span className="react__sum" aria-label={`${total} reactions`}>
          <span className="react__top" aria-hidden>
            {others.map((e) => (
              <span key={e}>{e}</span>
            ))}
          </span>
          {compact(total)}
        </span>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            className="react__bar"
            role="menu"
            aria-label="Pick a reaction"
            initial={{ opacity: 0, y: 10, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 460, damping: 26 }}
          >
            {REACTIONS.map((r, i) => (
              <motion.button
                key={r.type}
                type="button"
                role="menuitemradio"
                aria-checked={state.mine === r.type}
                className={cx('react__opt', state.mine === r.type && 'is-on')}
                title={r.label}
                onClick={() => pick(r.type)}
                initial={{ opacity: 0, y: 12, scale: 0.4 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.03 * i, type: 'spring', stiffness: 520, damping: 18 }}
              >
                <span className="react__emoji" aria-hidden>
                  {r.emoji}
                </span>
                <span className="react__label">{r.label}</span>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
