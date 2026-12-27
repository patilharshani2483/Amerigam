import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { InputHTMLAttributes, KeyboardEvent, TextareaHTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { searchApi } from '../../api/endpoints';
import { useDebounce } from '../../hooks/useDebounce';
import { Avatar } from './Avatar';
import { VerifiedBadge } from './VerifiedBadge';
import { cx } from '../../utils/format';

type Common = {
  value: string;
  onValueChange: (v: string) => void;
  /** Where the suggestion list opens relative to the field. */
  placement?: 'below' | 'above';
};
type Props =
  | (Common & { multiline: true } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'>)
  | (Common & { multiline?: false } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>);

/** The "@term" being typed just before the caret, if any. */
function activeMention(text: string, caret: number) {
  const m = /(^|[^a-z0-9._@])@([a-z0-9._]{1,30})$/i.exec(text.slice(0, caret));
  return m ? { term: m[2], start: caret - m[2].length - 1 } : null;
}

/**
 * Text input or textarea with @mention autocomplete. Typing "@ma" lists matching
 * members (avatar, name, @username) from the search API. ↑/↓ choose, Enter or Tab
 * inserts "@username ", Esc closes.
 */
export const MentionField = forwardRef<HTMLTextAreaElement | HTMLInputElement, Props>(function MentionField(props, ref) {
  const { value, onValueChange, placement = 'below', multiline, className, onKeyDown, ...rest } = props;
  const el = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  useImperativeHandle(ref, () => el.current!);
  const [mention, setMention] = useState<{ term: string; start: number } | null>(null);
  const [index, setIndex] = useState(0);
  const term = useDebounce(mention?.term ?? '', 150);

  const people = useQuery({
    queryKey: ['mention', term],
    queryFn: () => searchApi.suggestions(term),
    enabled: term.length >= 1,
    staleTime: 30_000,
    select: (rows) => rows.filter((r) => r.kind === 'person' && r.username),
  });
  const list = mention ? (people.data ?? []) : [];
  const open = !!mention && list.length > 0;

  useEffect(() => setIndex(0), [term]);

  const sync = (text: string, caret: number | null) => setMention(caret == null ? null : activeMention(text, caret));

  const insert = (username: string) => {
    if (!mention || !el.current) return;
    const caret = el.current.selectionStart ?? value.length;
    const next = `${value.slice(0, mention.start)}@${username} ${value.slice(caret)}`;
    const pos = mention.start + username.length + 2;
    onValueChange(next);
    setMention(null);
    requestAnimationFrame(() => {
      el.current?.focus();
      el.current?.setSelectionRange(pos, pos);
    });
  };

  const keyDown = (e: KeyboardEvent<HTMLTextAreaElement & HTMLInputElement>) => {
    if (open) {
      if (e.key === 'ArrowDown') return e.preventDefault(), setIndex((i) => (i + 1) % list.length);
      if (e.key === 'ArrowUp') return e.preventDefault(), setIndex((i) => (i - 1 + list.length) % list.length);
      if (e.key === 'Enter' || e.key === 'Tab') return e.preventDefault(), insert(list[index].username!);
      if (e.key === 'Escape') return e.preventDefault(), setMention(null);
    }
    (onKeyDown as ((ev: typeof e) => void) | undefined)?.(e);
  };

  const shared = {
    ref: el,
    value,
    className,
    onChange: (e: { target: HTMLTextAreaElement | HTMLInputElement }) => {
      onValueChange(e.target.value);
      sync(e.target.value, e.target.selectionStart);
    },
    onKeyDown: keyDown,
    onClick: (e: { currentTarget: HTMLTextAreaElement | HTMLInputElement }) => sync(e.currentTarget.value, e.currentTarget.selectionStart),
    onBlur: () => setTimeout(() => setMention(null), 120),
    'aria-autocomplete': 'list' as const,
    'aria-expanded': open,
  };

  return (
    <div className="mention-field">
      {multiline ? (
        <textarea {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...shared} />
      ) : (
        <input {...(rest as InputHTMLAttributes<HTMLInputElement>)} {...shared} />
      )}
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            className={cx('mention-list glass', `mention-list--${placement}`)}
            initial={{ opacity: 0, y: placement === 'below' ? -6 : 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.16 }}
          >
            {list.map((p, i) => (
              <li key={p.username} role="option" aria-selected={i === index}>
                <button
                  type="button"
                  className={cx(i === index && 'is-active')}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => insert(p.username!)}
                >
                  <Avatar src={p.imageUrl} name={p.label} size={30} />
                  <span className="grow ellipsis">
                    <b>{p.label}</b> {p.verified && <VerifiedBadge size={12} org={p.isOrganization} />}
                    <span className="t-xs t-muted"> {p.sub}</span>
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
});
