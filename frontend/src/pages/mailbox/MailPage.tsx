import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { mailApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Icon } from '../../components/common/Icon';
import { Avatar } from '../../components/common/Avatar';
import { VerifiedBadge } from '../../components/common/VerifiedBadge';
import { Sheet } from '../../components/common/Sheet';
import { ErrorState, Loader } from '../../components/common/States';
import { MailAttachmentFull } from '../../components/messaging/MailAttachments';
import { ComposeSheet } from '../../components/messaging/ComposeSheet';
import { cx, mailTimeUpper } from '../../utils/format';

/** Mail 1–4: message detail with attachments, quick replies, Reply / Forward. */
export default function MailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [showTo, setShowTo] = useState(false);
  const [replying, setReplying] = useState(false);
  const [forwarding, setForwarding] = useState(false);
  const [reply, setReply] = useState('');
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const thread = useQuery({ queryKey: ['mail', 'thread', id], queryFn: () => mailApi.get(id) });

  useEffect(() => {
    if (thread.isSuccess) void qc.invalidateQueries({ queryKey: ['mail', 'unread'] });
  }, [thread.isSuccess, qc]);
  useEffect(() => {
    if (replying) replyRef.current?.focus();
  }, [replying]);

  const fail = (e: unknown) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error');
  const star = useMutation({
    mutationFn: () => mailApi.star(id, !thread.data!.starred),
    onSuccess: (r) => {
      qc.setQueryData(['mail', 'thread', id], { ...thread.data!, starred: r.starred });
      void qc.invalidateQueries({ queryKey: ['mail', 'list'] });
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => mailApi.remove(id),
    onSuccess: () => {
      toast.show('Conversation deleted', 'success');
      void qc.invalidateQueries({ queryKey: ['mail'] });
      navigate('/mailbox', { replace: true });
    },
    onError: fail,
  });
  const unread = useMutation({
    mutationFn: () => mailApi.markUnread(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['mail'] });
      navigate('/mailbox');
    },
    onError: fail,
  });
  const send = useMutation({
    mutationFn: (body: string) => mailApi.reply(id, body),
    onSuccess: () => {
      setReply('');
      setReplying(false);
      toast.show('Reply sent', 'success');
      void qc.invalidateQueries({ queryKey: ['mail'] });
    },
    onError: fail,
  });

  const t = thread.data;
  const first = t?.messages[0];
  const others = t?.participants.filter((p) => p.id !== user?.id) ?? [];
  const lastIncoming = t ? [...t.messages].reverse().find((m) => m.sender.id !== user?.id) : undefined;

  return (
    <div className="page mail">
      <header className="mail__bar">
        <button className="icon-btn" onClick={() => navigate('/mailbox')} aria-label="Back to mailbox">
          <Icon name="back" size={26} stroke={1.5} />
        </button>
        <span className="grow" />
        {t && (
          <>
            <button className="icon-btn" onClick={() => remove.mutate()} aria-label="Delete conversation" disabled={remove.isPending}>
              <Icon name="trash" size={24} />
            </button>
            <button className={cx('icon-btn', t.starred && 't-accent')} onClick={() => star.mutate()} aria-pressed={t.starred} aria-label={t.starred ? 'Unstar' : 'Star'}>
              <Icon name={t.starred ? 'star-fill' : 'star'} size={24} />
            </button>
            <button className="icon-btn" onClick={() => setMenu(true)} aria-label="More">
              <Icon name="more-v" size={24} />
            </button>
          </>
        )}
      </header>
      {thread.isLoading && <Loader />}
      {thread.isError && <ErrorState error={thread.error} />}
      {t && first && (
        <article className="mail__body px">
          <div className="mail__from">
            <Link to={`/u/${first.sender.username}`} className="mail__avatar-link" aria-label={`View ${first.sender.displayName}'s profile`}>
              <Avatar src={first.sender.avatarUrl} name={first.sender.displayName} size={58} />
            </Link>
            <div className="grow">
              <Link to={`/u/${first.sender.username}`} className="mail__sender">
                {first.sender.displayName} {first.sender.verified && <VerifiedBadge size={16} org={first.sender.isOrganization} />}
              </Link>
              <button className="mail__to" onClick={() => setShowTo((v) => !v)} aria-expanded={showTo}>
                to {first.sender.id === user?.id ? others.map((o) => o.displayName).join(', ') : 'me'} <Icon name="chevron-down" size={14} />
              </button>
            </div>
            <time className="mail__time">{mailTimeUpper(first.createdAt)}</time>
          </div>
          <AnimatePresence>
            {showTo && (
              <motion.dl className="mail__details card" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                <dt>From</dt>
                <dd>@{first.sender.username}</dd>
                <dt>To</dt>
                <dd>{t.participants.filter((p) => p.id !== first.sender.id).map((p) => '@' + p.username).join(', ')}</dd>
                <dt>Date</dt>
                <dd>{new Date(first.createdAt).toLocaleString()}</dd>
              </motion.dl>
            )}
          </AnimatePresence>
          <h1 className="mail__subject">{t.subject}</h1>

          {t.messages.map((m, i) => (
            <section key={m.id} className={cx('mail__msg', i > 0 && 'mail__msg--reply')}>
              {i > 0 && (
                <div className="mail__msg-head">
                  <Link to={`/u/${m.sender.username}`} className="mail__avatar-link" aria-label={`View ${m.sender.displayName}'s profile`}>
                    <Avatar src={m.sender.avatarUrl} name={m.sender.displayName} size={32} />
                  </Link>
                  <Link to={`/u/${m.sender.username}`}>
                    <b>{m.sender.id === user?.id ? 'You' : m.sender.displayName}</b>
                  </Link>
                  <time className="t-xs t-muted">{mailTimeUpper(m.createdAt)}</time>
                </div>
              )}
              <div className={cx('prewrap', m.attachments.some((a) => a.type === 'participation') && 'mail__center')}>{m.body}</div>
              {m.attachments.map((a, j) => (
                <motion.div key={j} initial={{ opacity: 0, y: 20, rotateX: 12 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.15 + j * 0.1 }} style={{ transformPerspective: 900 }}>
                  <MailAttachmentFull attachment={a} />
                </motion.div>
              ))}
            </section>
          ))}

          {lastIncoming && lastIncoming.quickReplies.length > 0 && t.messages[t.messages.length - 1].id === lastIncoming.id && (
            <div className="quick-replies">
              {lastIncoming.quickReplies.map((qr) => (
                <button key={qr} className="btn btn--ghost" disabled={send.isPending} onClick={() => send.mutate(qr)}>
                  {qr}
                </button>
              ))}
            </div>
          )}

          <AnimatePresence>
            {replying && (
              <motion.form
                className="reply-box card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (reply.trim()) send.mutate(reply.trim());
                }}
              >
                <textarea ref={replyRef} className="textarea" placeholder={`Reply to ${lastIncoming?.sender.displayName ?? 'conversation'}…`} value={reply} onChange={(e) => setReply(e.target.value)} rows={4} />
                <div className="row gap-2" style={{ justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn--surface btn--sm" onClick={() => setReplying(false)}>
                    Cancel
                  </button>
                  <button className="btn btn--accent btn--sm" disabled={!reply.trim() || send.isPending}>
                    {send.isPending ? <span className="spinner spinner--sm" /> : 'Send'}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </article>
      )}

      {t && (
        /* automated mails (Amerigam Events) cannot be replied to, so only Forward is offered there */
        <div className={first?.sender.username === 'amerigam.events' ? 'mail__actions mail__actions--single' : 'mail__actions'}>
          {first?.sender.username !== 'amerigam.events' && (
            <button className="btn btn--accent btn--lg" onClick={() => setReplying(true)}>
              <Icon name="reply" size={22} /> Reply
            </button>
          )}
          <button className="btn btn--surface btn--lg" onClick={() => setForwarding(true)}>
            <Icon name="forward" size={22} /> Forward
          </button>
        </div>
      )}

      <Sheet open={menu} onClose={() => setMenu(false)} title="Conversation">
        <div className="menu-list">
          <button onClick={() => unread.mutate()}>
            <Icon name="mail" size={20} /> Mark as unread
          </button>
          {first && first.sender.id !== user?.id && (
            <button onClick={() => navigate(`/u/${first.sender.username}`)}>
              <Icon name="user" size={20} /> View {first.sender.displayName}
            </button>
          )}
          <button className="t-accent" onClick={() => remove.mutate()}>
            <Icon name="trash" size={20} /> Delete conversation
          </button>
        </div>
      </Sheet>
      <ComposeSheet open={forwarding} onClose={() => setForwarding(false)} mode="forward" threadId={id} />
    </div>
  );
}
