import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Profile } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Sheet } from '../common/Sheet';
import { TextArea, TextField } from '../common/Field';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { GenderPicker, type GenderChoice } from '../common/GenderPicker';
import { defaultAvatarFor, isDefaultAvatar } from '../../utils/avatar';

export function EditProfileSheet({ open, onClose, profile }: { open: boolean; onClose: () => void; profile: Profile }) {
  const { user: me, setUser } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [about, setAbout] = useState(profile.about);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [hero, setHero] = useState<File | null>(null);
  const startGender: GenderChoice = me?.gender ?? 'unspecified';
  const [gender, setGender] = useState<GenderChoice>(startGender);
  const [resetAvatar, setResetAvatar] = useState(false);
  const hasPhoto = !isDefaultAvatar(profile.avatarUrl);
  const [err, setErr] = useState<ApiError | null>(null);

  const save = useMutation({
    mutationFn: () => userApi.update({ displayName, bio, about, avatar, hero, gender: gender !== startGender ? gender : undefined, resetAvatar: resetAvatar && !avatar ? true : undefined }),
    onSuccess: ({ user }) => {
      setUser(user);
      toast.show('Profile updated', 'success');
      void qc.invalidateQueries(); // the new name / picture must show on posts and comments already loaded too
      onClose();
    },
    onError: (e) => setErr(e instanceof ApiError ? e : null),
  });

  return (
    <Sheet open={open} onClose={onClose} title="Edit profile">
      <form
        className="stack gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setErr(null);
          save.mutate();
        }}
      >
        <div className="row gap-4">
          <label className="edit-avatar">
            <Avatar src={avatar ? URL.createObjectURL(avatar) : resetAvatar || (gender !== startGender && !hasPhoto) ? defaultAvatarFor(gender, profile.username) : profile.avatarUrl} name={displayName} size={72} />
            <span className="edit-avatar__badge">
              <Icon name="camera" size={16} />
            </span>
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { setAvatar(e.target.files?.[0] ?? null); setResetAvatar(false); }} />
            <span className="sr-only">Change profile photo</span>
          </label>
          <label className="btn btn--surface btn--sm">
            <Icon name="image" size={16} /> {hero ? hero.name.slice(0, 18) : 'Profile stage image'}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => setHero(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        {hasPhoto && !avatar && (
          <button type="button" className="btn btn--ghost btn--sm edit-avatar__reset" onClick={() => setResetAvatar((v) => !v)} aria-pressed={resetAvatar}>
            {resetAvatar ? 'Keep my photo' : 'Use default avatar'}
          </button>
        )}
        <GenderPicker value={gender} onChange={setGender} />
        <p className="t-xs t-faint">Your default avatar follows this choice. An uploaded photo always takes priority.</p>
        <TextField label="Name" hideLabel={false} value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} error={err?.field('displayName')} />
        <TextField label="Bio" hideLabel={false} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} error={err?.field('bio')} />
        <TextArea label="About" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={4000} rows={6} placeholder="Tell people about yourself" />
        {err && !err.details && <p className="field__error">{err.message}</p>}
        <button className="btn btn--accent btn--block" disabled={save.isPending}>
          {save.isPending ? <span className="spinner spinner--sm" /> : 'Save changes'}
        </button>
      </form>
    </Sheet>
  );
}
