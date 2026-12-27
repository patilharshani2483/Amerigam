import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { commentApi, userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Comment, Paged } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { SmartImage } from '../common/SmartImage';
import { EmptyState, ErrorState, Loader } from '../common/States';
import { Reveal } from '../animations/Reveal';
import { MentionField } from '../common/MentionField';
import { RichText } from '../common/RichText';
import { compact, cx, timeAgo } from '../../utils/format';

interface Props {
  queryKey: unknown[];
  load: (cursor?: string) => Promise<Paged<Comment>>;
  submit: (v: { content: string; parentId?: string; image?: File | null }) => Promise<Comment>;
  emptyTitle?: string;
  /** when set, the composer is replaced by this note (e.g. invite-only boards for non-members) */
  lockedNote?: string;
}

/** Comments screen: avatar + @handle + text, Reply, a "+" connect button and Respect per comment. */
export function CommentThread({ queryKey, load, submit, emptyTitle = 'Start the conversation', lockedNote }: Props) {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [text, setText] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  const q = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => load(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const all = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  const roots = all.filter((c) => !c.parentId);
  const repliesOf = (id: string) => all.filter((c) => c.parentId === id);

  const post = useMutation({
    mutationFn: () => submit({ content: text.trim(), parentId: replyTo?.parentId ?? replyTo?.id, image }),
    onSuccess: () => {
      setText('');
      setImage(null);
      setReplyTo(null);
      void qc.invalidateQueries({ queryKey });
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Could not post comment', 'error'),
  });

  if (q.isLoading) return <Loader />;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />;

  return (
    <div className="thread">
      {roots.length === 0 ? (
        <EmptyState icon="cards" title={emptyTitle}>
          Be the first to share your thoughts.
        </EmptyState>
      ) : (
        <ul className="thread__list">
          {roots.map((c, i) => (
            <Reveal as="li" key={c.id} delay={Math.min(i, 6) * 0.04}>
              <CommentItem comment={c} onReply={() => { setReplyTo(c); inputRef.current?.focus(); }} />
              {repliesOf(c.id).length > 0 && (
                <ul className="thread__replies">
                  {repliesOf(c.id).map((r) => (
                    <li key={r.id}>
                      <CommentItem comment={r} onReply={() => { setReplyTo(r); inputRef.current?.focus(); }} small />
                    </li>
                  ))}
                </ul>
              )}
            </Reveal>
          ))}
        </ul>
      )}
      {q.hasNextPage && (
        <button className="btn btn--surface btn--sm" style={{ margin: '0 auto' }} onClick={() => void q.fetchNextPage()} disabled={q.isFetchingNextPage}>
          Load more
        </button>
      )}

      {lockedNote ? (
        <p className="thread__composer thread__locked glass">
          <Icon name="lock" size={18} /> {lockedNote}
        </p>
      ) : (
      <form
        className="thread__composer glass"
        onSubmit={(e) => {
          e.preventDefault();
          if (!user) return navigate('/login');
          if (text.trim()) post.mutate();
        }}
      >
        {replyTo && (
          <div className="thread__replying">
            Replying to @{replyTo.author.username}
            <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply">
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
        {image && (
          <div className="thread__replying">
            <Icon name="image" size={14} /> {image.name}
            <button type="button" onClick={() => setImage(null)} aria-label="Remove image">
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
        <div className="row gap-2">
          <Avatar src={user?.avatarUrl} name={user?.displayName ?? 'You'} size={46} />
          <MentionField
            ref={inputRef}
            className="thread__input"
            placeholder="what do you think of this?"
            value={text}
            onValueChange={setText}
            placement="above"
            maxLength={1000}
            aria-label="Write a comment"
          />
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
          <button type="button" className="icon-btn icon-btn--sm" aria-label="Attach image" onClick={() => fileRef.current?.click()}>
            <Icon name="image" size={22} />
          </button>
          <button type="button" className="icon-btn icon-btn--sm" aria-label="Attach GIF" onClick={() => fileRef.current?.click()}>
            <Icon name="gif" size={22} />
          </button>
          {text.trim() && (
            <button className="icon-btn icon-btn--sm t-accent" aria-label="Send comment" disabled={post.isPending}>
              <Icon name="send" size={20} />
            </button>
          )}
        </div>
      </form>
      )}
    </div>
  );
}

function CommentItem({ comment, onReply, small }: { comment: Comment; onReply: () => void; small?: boolean }) {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [respect, setRespect] = useState({ on: comment.viewer.respected, n: comment.counts.respects });
  const [following, setFollowing] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  // the menu closes on a tap / click anywhere else, or Escape (touch screens have no mouse-leave)
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !moreRef.current?.contains(t)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);
  const mine = user?.id === comment.author.id;

  const respectMut = useMutation({
    mutationFn: () => commentApi.respect(comment.id),
    onMutate: () => setRespect((r) => ({ on: !r.on, n: r.n + (r.on ? -1 : 1) })),
    onSuccess: (r) => setRespect({ on: r.respected, n: r.count }),
    onError: (e) => {
      setRespect({ on: comment.viewer.respected, n: comment.counts.respects });
      toast.show(e instanceof ApiError ? e.message : 'Failed', 'error');
    },
  });
  const follow = useMutation({
    mutationFn: () => userApi.follow(comment.author.username),
    onSuccess: (r) => {
      setFollowing(r.following);
      toast.show(r.following ? `Connected with @${comment.author.username}` : `Disconnected from @${comment.author.username}`, 'success');
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });
  const del = useMutation({
    mutationFn: () => commentApi.remove(comment.id),
    onSuccess: () => void qc.invalidateQueries(),
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });

  return (
    <div className={cx('comment', small && 'comment--reply')}>
      <Link to={`/u/${comment.author.username}`}>
        <Avatar src={comment.author.avatarUrl} name={comment.author.displayName} size={small ? 40 : 58} />
      </Link>
      <div className="comment__body">
        <Link to={`/u/${comment.author.username}`} className="comment__handle">
          @{comment.author.username}
        </Link>
        <p className="comment__text prewrap">
          <RichText text={comment.content} />
        </p>
        {comment.imageUrl && <SmartImage src={comment.imageUrl} alt="Comment attachment" className="comment__img" />}
        <div className="comment__meta">
          <button onClick={onReply} title={timeAgo(comment.createdAt)}>
            Reply
          </button>
        </div>
      </div>
      <div className="comment__side">
        <div className="comment__tools">
          {!mine && user && (
            <button className={cx('comment__connect', following && 'is-on')} aria-label={following ? 'Disconnect' : `Connect with @${comment.author.username}`} onClick={() => follow.mutate()}>
              <Icon name={following ? 'check' : 'plus'} size={13} stroke={2.6} />
            </button>
          )}
          <button ref={moreRef} className="comment__more" aria-label="Comment options" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <Icon name="more-v" size={14} stroke={2.4} />
          </button>
          <AnimatePresence>
          {menu && (
            <motion.div
              ref={menuRef}
              className="comment__menu"
              role="menu"
              onMouseLeave={() => setMenu(false)}
              initial={{ opacity: 0, scale: 0.92, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -2, transition: { duration: 0.12 } }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: '100% 0%' }}
            >
              <button role="menuitem" onClick={() => (setMenu(false), onReply())}>
                Reply
              </button>
              <button
                role="menuitem"
                onClick={() => {
                  setMenu(false);
                  void navigator.clipboard?.writeText(comment.content);
                  toast.show('Comment copied', 'success');
                }}
              >
                Copy text
              </button>
              {(mine || user?.role === 'ADMIN') && (
                <button role="menuitem" className="t-accent" onClick={() => (setMenu(false), del.mutate())} disabled={del.isPending}>
                  Delete
                </button>
              )}
              <span className="comment__menu-time">{timeAgo(comment.createdAt)}</span>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
        <button
          className={cx('comment__respect', respect.on && 'is-on')}
          aria-pressed={respect.on}
          disabled={mine || !user}
          aria-label={`Respect (${respect.n})`}
          onClick={() => respectMut.mutate()}
        >
          <Icon name={respect.on ? 'hand-heart-fill' : 'hand-heart'} size={22} />
          {respect.n > 0 && <span>{compact(respect.n)}</span>}
        </button>
      </div>
    </div>
  );
}
