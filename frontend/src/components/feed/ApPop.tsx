import { useEffect, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from '../common/Icon';
import { AnimatedCounter } from '../animations/AnimatedCounter';
import { cx } from '../../utils/format';

/**
 * Small AP bubble under the AP button: just how many AP the post has. The hands in it give / take
 * back your AP (not on your own post). Closes on a tap outside or Escape.
 */
export function ApPop({
  open,
  onClose,
  anchor,
  n,
  on,
  canGive,
  pending,
  onToggle,
}: {
  open: boolean;
  onClose: () => void;
  anchor: RefObject<HTMLElement | null>;
  n: number;
  on: boolean;
  canGive: boolean;
  pending: boolean;
  onToggle: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !anchor.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open, onClose, anchor]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="ap-bubble"
          role="dialog"
          aria-label={`${n} AP on this post`}
          initial={{ opacity: 0, y: -6, scale: 0.7 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 520, damping: 28 }}
        >
          <button
            type="button"
            className={cx('ap-bubble__icon', on && 'is-on')}
            disabled={!canGive || pending}
            aria-pressed={on}
            aria-label={on ? 'Take back your AP' : 'Give AP'}
            title={canGive ? (on ? 'Take back your AP' : 'Give AP') : 'AP'}
            onClick={onToggle}
          >
            <Icon name={on ? 'respect-fill' : 'respect'} size={18} />
          </button>
          <b className="ap-bubble__n">
            <AnimatedCounter value={n} />
          </b>
          <span className="ap-bubble__unit">AP</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
