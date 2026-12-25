import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mailApi, userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { Sheet } from '../common/Sheet';
import { TextArea, TextField } from '../common/Field';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';

interface Props {
  open: boolean;
  onClose: () => void;
  mode?: 'compose' | 'forward';
  threadId?: string;
  initialTo?: string;
}

/** New mail or forward: recipient picker (search by name / @username), subject, message. */
export function ComposeSheet({ open, onClose, mode = 'compose', threadId, initialTo }: Props) {
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [to, setTo] = useState<string[]>(initialTo ? [initialTo] : []);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [err, setErr] = useState<ApiError | null>(null);
  const people = useQuery({ queryKey: ['contacts', dq], queryFn: () => userApi.contacts(dq), enabled: open && dq.length > 0 });

  const send = useMutation({
    mutationFn: () => (mode === 'forward' ? mailApi.forward(threadId!, to, body) : mailApi.compose({ to, subject, body })),
    onSuccess: (r) => {
      toast.show(mode === 'forward' ? 'Forwarded' : 'Message sent', 'success');
      void qc.invalidateQueries({ queryKey: ['mail'] });
      setTo([]);
      setSubject('');
      setBody('');
      onClose();
      navigate(`/mailbox/${r.id}`);
    },
    onError: (e) => setErr(e instanceof ApiError ? e : null),
  });

  return (
    <Sheet open={open} onClose={onClose} title={mode === 'forward' ? 'Forward' : 'New message'}>
      <form
        className="stack gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setErr(null);
          send.mutate();
        }}
      >
        <div className="recipients">
          {to.map((u) => (
            <span key={u} className="chip">
              @{u}
              <button type="button" onClick={() => setTo((t) => t.filter((x) => x !== u))} aria-label={`Remove ${u}`}>
                <Icon name="close" size={14} />
              </button>
            </span>
          ))}
          <input className="input" placeholder="To: search people" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Recipient" />
        </div>
        {people.data && q && (
          <ul className="people-pick">
            {people.data
              .filter((p) => !to.includes(p.username))
              .map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setTo((t) => [...t, p.username]);
                      setQ('');
                    }}
                  >
                    <Avatar src={p.avatarUrl} name={p.displayName} size={34} />
                    <span className="grow">{p.displayName}</span>
                    <span className="t-xs t-muted">@{p.username}</span>
                  </button>
                </li>
              ))}
            {people.data.length === 0 && <li className="t-sm t-muted" style={{ padding: 8 }}>No one found</li>}
          </ul>
        )}
        {err?.field('to') && <span className="field__error">{err.field('to')}</span>}
        {mode === 'compose' && <TextField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} error={err?.field('subject')} />}
        <TextArea label={mode === 'forward' ? 'Add a note (optional)' : 'Message'} value={body} onChange={(e) => setBody(e.target.value)} rows={6} error={err?.field('body')} />
        {err && !err.details && <p className="field__error">{err.message}</p>}
        <button className="btn btn--accent btn--block" disabled={send.isPending || !to.length}>
          {send.isPending ? <span className="spinner spinner--sm" /> : (
            <>
              <Icon name={mode === 'forward' ? 'forward' : 'send'} size={18} /> {mode === 'forward' ? 'Forward' : 'Send'}
            </>
          )}
        </button>
      </form>
    </Sheet>
  );
}
