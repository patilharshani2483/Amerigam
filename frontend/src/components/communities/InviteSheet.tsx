import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { communityApi, userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { Sheet } from '../common/Sheet';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { cx } from '../../utils/format';

/** Members invite people to an (invite-only) board. */
export function InviteSheet({ open, onClose, slug, name }: { open: boolean; onClose: () => void; slug: string; name: string }) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [picked, setPicked] = useState<string[]>([]);
  const people = useQuery({ queryKey: ['contacts', dq], queryFn: () => userApi.contacts(dq), enabled: open });

  const send = useMutation({
    mutationFn: () => communityApi.invite(slug, picked),
    onSuccess: ({ invited }) => {
      toast.show(invited ? `Invited ${invited} ${invited === 1 ? 'person' : 'people'} to ${name}` : 'They are already members or invited', 'success');
      setPicked([]);
      onClose();
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Could not send the invitations', 'error'),
  });

  return (
    <Sheet open={open} onClose={onClose} title="Invite to this board">
      <div className="stack gap-3">
        <p className="t-sm t-muted">Boards are invite-only. People you invite get a notification and can then join.</p>
        <div className="invite">
          <input className="input" placeholder="Search people to invite" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" autoFocus />
          <div className="invite__list no-scrollbar">
            {(people.data ?? []).map((p) => {
              const on = picked.includes(p.username);
              return (
                <button
                  type="button"
                  key={p.id}
                  className={cx('invite__person', on && 'is-on')}
                  onClick={() => setPicked((l) => (on ? l.filter((u) => u !== p.username) : [...l, p.username]))}
                  aria-pressed={on}
                >
                  <Avatar src={p.avatarUrl} name={p.displayName} size={40} />
                  <span className="ellipsis">{p.displayName}</span>
                  {on && <Icon name="check" size={14} stroke={2.6} />}
                </button>
              );
            })}
          </div>
        </div>
        <button className="btn btn--accent btn--block" disabled={!picked.length || send.isPending} onClick={() => send.mutate()}>
          {send.isPending ? <span className="spinner spinner--sm" /> : picked.length ? `Send ${picked.length} invite${picked.length > 1 ? 's' : ''}` : 'Choose people to invite'}
        </button>
      </div>
    </Sheet>
  );
}
