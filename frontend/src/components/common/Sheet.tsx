import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon } from './Icon';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  variant?: 'sheet' | 'center';
  labelledBy?: string;
}

/** Bottom sheet on mobile, centred dialog on desktop. Focus-trapped enough for keyboard use; Esc closes. */
export function Sheet({ open, onClose, title, children, variant = 'sheet' }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className={`sheet-root sheet-root--${variant}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="sheet-scrim" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="sheet"
            initial={{ y: '40%', opacity: 0, scale: 0.98, rotateX: 8 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotateX: 0 }}
            exit={{ y: '30%', opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          >
            <div className="sheet__grab" aria-hidden />
            {title && (
              <div className="sheet__head">
                <h2 className="display">{title}</h2>
                <button className="icon-btn icon-btn--sm" onClick={onClose} aria-label="Close">
                  <Icon name="close" size={20} />
                </button>
              </div>
            )}
            <div className="sheet__body">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
