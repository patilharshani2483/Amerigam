import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEFAULTS, isDefaultAvatar } from '../../utils/avatar';
import { Sheet } from '../common/Sheet';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { cx } from '../../utils/format';

const DISMISS_KEY = 'amg_avatar_prompt_later';
const ROWS = [
  { gender: 'female' as const, label: 'Female', list: DEFAULTS.female },
  { gender: 'male' as const, label: 'Male', list: DEFAULTS.male },
];
const keyOf = (url: string) => url.split('/').pop()!.replace('.svg', '');

/**
 * Accounts that never chose an avatar are asked once after logging in. The person taps the avatar
 * they like (the row it is in is their own choice of Female / Male — gender is never guessed from a
 * name or email), sees it large, and saves it. It then shows at once on every page. People with an
 * uploaded photo are not asked.
 */
export function AvatarPrompt() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [later, setLater] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1');
  const [pick, setPick] = useState<{ url: string; gender: 'female' | 'male' } | null>(null);
  const need = !!user && user.gender === null && isDefaultAvatar(user.avatarUrl) && !later;

  const save = useMutation({
    mutationFn: (v: { gender: 'female' | 'male' | 'unspecified'; defaultAvatar?: string }) => userApi.update(v),
    onSuccess: ({ user: u }) => {
      setUser(u);
      // posts, comments, profile and menus already on screen were loaded with the old picture
      void qc.invalidateQueries();
      toast.show(u.avatarUrl ? 'Your avatar is set' : 'Saved', 'success');
    },
    onError: () => toast.show('Could not save your avatar. Please try again.', 'error'),
  });

  if (!user) return null;
  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, '1'); // ask again next session, not on every page
    setLater(true);
  };

  return (
    <Sheet open={need} onClose={close} title="Choose your avatar">
      <div className="avatar-prompt">
        <div className="avatar-prompt__stage" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={pick?.url ?? 'none'}
              className="avatar-prompt__preview"
              initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.6, opacity: 0, rotate: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            >
              <Avatar src={pick?.url ?? null} name={user.displayName} size={124} glow={!!pick} />
            </motion.div>
          </AnimatePresence>
          <p className="avatar-prompt__hint t-sm t-muted">
            {pick ? 'Looks good! This will show on your profile, posts, comments and messages.' : 'Tap the one you like. You can upload your own photo anytime.'}
          </p>
        </div>

        {ROWS.map((row) => (
          <div key={row.gender} className="avatar-prompt__row">
            <span className="avatar-prompt__label">{row.label}</span>
            <div className="avatar-prompt__opts" role="radiogroup" aria-label={`${row.label} avatars`}>
              {row.list.map((url, i) => {
                const on = pick?.url === url;
                return (
                  <motion.button
                    key={url}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={`${row.label} avatar ${i + 1}`}
                    className={cx('avatar-prompt__opt', on && 'is-on')}
                    disabled={save.isPending}
                    onClick={() => setPick({ url, gender: row.gender })}
                    whileTap={{ scale: 0.9 }}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 * i + (row.gender === 'male' ? 0.12 : 0) }}
                  >
                    <Avatar src={url} name={`${row.label} avatar ${i + 1}`} size={66} />
                    {on && (
                      <motion.span className="avatar-prompt__check" initial={{ scale: 0 }} animate={{ scale: 1 }} aria-hidden>
                        <Icon name="check" size={13} stroke={3} />
                      </motion.span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}

        <button
          type="button"
          className="btn btn--accent btn--block avatar-prompt__save"
          disabled={!pick || save.isPending}
          onClick={() => pick && save.mutate({ gender: pick.gender, defaultAvatar: keyOf(pick.url) })}
        >
          {save.isPending ? <span className="spinner spinner--sm" /> : 'Use this avatar'}
        </button>
        <button type="button" className="btn btn--ghost btn--sm avatar-prompt__skip" disabled={save.isPending} onClick={() => save.mutate({ gender: 'unspecified' })}>
          Prefer not to say
        </button>
      </div>
    </Sheet>
  );
}
