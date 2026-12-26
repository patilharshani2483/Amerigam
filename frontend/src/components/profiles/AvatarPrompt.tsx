import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { userApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { defaultAvatarFor, isDefaultAvatar } from '../../utils/avatar';
import { Sheet } from '../common/Sheet';
import { Avatar } from '../common/Avatar';
import type { GenderChoice } from '../common/GenderPicker';

const DISMISS_KEY = 'amg_avatar_prompt_later';

/**
 * Accounts created before gender-based avatars existed have never been asked. They get this one
 * question once after logging in; after one tap the matching avatar is saved and used everywhere.
 * Gender is never guessed from a name or email. People with an uploaded photo are not asked.
 */
export function AvatarPrompt() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [later, setLater] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1');
  const need = !!user && user.gender === null && isDefaultAvatar(user.avatarUrl) && !later;

  const save = useMutation({
    mutationFn: (gender: GenderChoice) => userApi.update({ gender }),
    onSuccess: ({ user: u }) => {
      setUser(u);
      toast.show(u.avatarUrl ? 'Your avatar is set' : 'Saved', 'success');
    },
    onError: () => toast.show('Could not save your avatar. Please try again.', 'error'),
  });

  if (!user) return null;
  const close = () => {
    sessionStorage.setItem(DISMISS_KEY, '1'); // ask again next session, not on every page
    setLater(true);
  };
  const options: { value: Exclude<GenderChoice, 'unspecified'>; label: string }[] = [
    { value: 'female', label: 'Female' },
    { value: 'male', label: 'Male' },
  ];

  return (
    <Sheet open={need} onClose={close} title="Choose your avatar">
      <div className="avatar-prompt">
        <p className="t-sm t-muted">Pick one and it will appear on your profile, posts, comments and messages. You can upload your own photo anytime.</p>
        <div className="avatar-prompt__opts">
          {options.map((o) => (
            <button key={o.value} type="button" className="avatar-prompt__opt" disabled={save.isPending} onClick={() => save.mutate(o.value)}>
              <Avatar src={defaultAvatarFor(o.value, user.username)} name={o.label} size={104} glow />
              <span>{o.label}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--ghost btn--sm avatar-prompt__skip" disabled={save.isPending} onClick={() => save.mutate('unspecified')}>
          Prefer not to say
        </button>
      </div>
    </Sheet>
  );
}
