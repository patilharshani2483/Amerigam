import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { postApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Post } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { SmartImage } from '../common/SmartImage';
import { MediaFx } from '../common/MediaFx';
import { UserName } from '../common/UserName';
import { Sheet } from '../common/Sheet';
import { ShareSheet } from './ShareSheet';
import { ReactionPicker } from './ReactionPicker';
import { ApPop } from './ApPop';
import { RichText } from '../common/RichText';
import { absoluteUrl, compact, cx, timeAgo } from '../../utils/format';

/**
 * Feed post, laid out like "Home Page with Post": avatar column; name, @handle and the
 * time / AP / more controls on one line; text below; a wide photo runs from the avatar's
 * left edge across the full width; action row.
 */
export const PostCard = memo(function PostCard({ post, detail = false }: { post: Post; detail?: boolean }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [respect, setRespect] = useState({ on: post.viewer.respected, n: post.counts.respects });
  const [saved, setSaved] = useState(post.viewer.saved);
  const [repost, setRepost] = useState({ on: post.viewer.reposted, n: post.counts.reposts });
  const [menu, setMenu] = useState(false);
  const [share, setShare] = useState(false);
  const [apOpen, setApOpen] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const apAnchor = useRef<HTMLSpanElement>(null);
  const closeAp = useCallback(() => setApOpen(false), []);
  const isMine = user?.id === post.author.id;

  // Counts pushed live over the socket land in the query cache; follow them unless a request is in flight.
  useEffect(() => setRespect((r) => ({ ...r, n: post.counts.respects })), [post.counts.respects]);
  useEffect(() => setRepost((r) => ({ ...r, n: post.counts.reposts })), [post.counts.reposts]);
  const openPost = () => navigate(`/post/${post.id}`);

  const requireUser = () => {
    if (!user) navigate('/login');
    return !!user;
  };
  const fail = (e: unknown) => toast.show(e instanceof ApiError ? e.message : 'Action failed', 'error');

  const respectMut = useMutation({
    mutationFn: () => postApi.respect(post.id),
    onMutate: () => setRespect((r) => ({ on: !r.on, n: r.n + (r.on ? -1 : 1) })),
    onSuccess: (r) => setRespect({ on: r.respected, n: r.count }),
    onError: (e) => {
      setRespect({ on: post.viewer.respected, n: post.counts.respects });
      fail(e);
    },
  });
  const saveMut = useMutation({
    mutationFn: () => postApi.save(post.id),
    onMutate: () => setSaved((s) => !s),
    onSuccess: (r) => {
      setSaved(r.saved);
      toast.show(r.saved ? 'Saved to your collection' : 'Removed from saved', 'success');
      void qc.invalidateQueries({ queryKey: ['saved'] });
    },
    onError: (e) => {
      setSaved(post.viewer.saved);
      fail(e);
    },
  });
  const repostMut = useMutation({
    mutationFn: () => postApi.repost(post.id),
    onMutate: () => setRepost((r) => ({ on: !r.on, n: r.n + (r.on ? -1 : 1) })),
    onSuccess: (r) => {
      setRepost({ on: r.reposted, n: r.count });
      toast.show(r.reposted ? 'Reposted' : 'Repost removed', 'success');
    },
    onError: (e) => {
      setRepost({ on: post.viewer.reposted, n: post.counts.reposts });
      fail(e);
    },
  });
  const deleteMut = useMutation({
    mutationFn: () => postApi.remove(post.id),
    onSuccess: () => {
      toast.show('Post deleted', 'success');
      setMenu(false);
      void qc.invalidateQueries({ queryKey: ['feed'] });
      void qc.invalidateQueries({ queryKey: ['profile'] });
      if (detail) navigate('/');
    },
    onError: fail,
  });

  const [lead, ...rest] = post.content.split(/\n\s*\n/);
  const side = post.layout === 'SIDE' && post.imageUrl;

  return (
    <article className={cx('post', detail && 'post--detail')}>
      <Link to={`/u/${post.author.username}`} className="post__avatar" aria-label={post.author.displayName}>
        <Avatar src={post.author.avatarUrl} name={post.author.displayName} size={58} />
      </Link>
      <div className="post__body">
        <header className="post__head">
          <UserName user={post.author} size="lg" inline />
          <span className="post__time t-muted">{timeAgo(post.createdAt)}</span>
          <span className="ap-anchor" ref={apAnchor}>
          <button
            className={cx('post__respect', respect.on && 'is-on')}
            aria-pressed={respect.on}
            aria-haspopup="dialog"
            aria-expanded={apOpen}
            aria-label={`${respect.n} AP. Show details`}
            title="AP on this post"
            onClick={() => setApOpen((o) => !o)}
          >
            <Icon key={popKey} name={respect.on ? 'respect-fill' : 'respect'} size={18} className={popKey ? 'pop' : ''} />
            {respect.n > 0 && <span>{compact(respect.n)}</span>}
          </button>
          <ApPop
            open={apOpen}
            onClose={closeAp}
            anchor={apAnchor}
            n={respect.n}
            on={respect.on}
            canGive={!isMine}
            pending={respectMut.isPending}
            onToggle={() => {
              if (!requireUser()) return;
              setPopKey((k) => k + 1);
              respectMut.mutate();
            }}
          />
          </span>
          <button className="icon-btn icon-btn--sm post__more" aria-label="More options" onClick={() => setMenu(true)}>
            <Icon name="more-v" size={18} />
          </button>
        </header>

        {post.community && (
          <Link to={`/discussion/${post.community.slug}`} className="post__community">
            <Icon name="planet" size={13} /> {post.community.name}
          </Link>
        )}

        {(side ? lead : post.content) && (
          <div
            className="post__text prewrap"
            role="link"
            tabIndex={0}
            onClick={openPost}
            onKeyDown={(e) => e.key === 'Enter' && openPost()}
          >
            <RichText text={side ? lead : post.content} />
          </div>
        )}

        {post.linkUrl && <LinkCard url={post.linkUrl} />}

        {post.imageUrl && !side && (
          <Link to={`/post/${post.id}`} className="post__media" aria-label="Open post">
            <SmartImage src={post.imageUrl} alt={`Post by ${post.author.displayName}`} />
            <MediaFx src={post.imageUrl} />
          </Link>
        )}
        {side && (
          <div className={cx('post__side', !rest.join('').trim() && 'is-solo')}>
            <Link to={`/post/${post.id}`} className="post__media post__media--tall">
              <SmartImage src={post.imageUrl} alt={`Post by ${post.author.displayName}`} />
              <MediaFx src={post.imageUrl} />
              {/* mention tag: the person, half-tucked behind the photo's edge, with an @ mark */}
              <span className="post__media-tag" aria-label={`@${post.author.username}`}>
                <Avatar src={post.author.avatarUrl} name={post.author.displayName} size={38} />
                <span className="post__media-at" aria-hidden>@</span>
              </span>
            </Link>
            {rest.join('').trim() && (
              <p className="post__side-text prewrap">
                <RichText text={rest.join('\n\n')} />
              </p>
            )}
          </div>
        )}

        <footer className="post__actions">
          <ReactionPicker post={post} requireUser={requireUser} />
          <Link to={`/post/${post.id}/discussion`} className="icon-btn icon-btn--sm post__count" aria-label={`${post.counts.comments} comments. Open the discussion board`}>
            <Icon name="cards" size={20} />
            {post.counts.comments > 0 && <span>{compact(post.counts.comments)}</span>}
          </Link>
          <button className={cx('icon-btn icon-btn--sm post__count', repost.on && 't-accent')} aria-pressed={repost.on} aria-label="Repost" onClick={() => requireUser() && repostMut.mutate()}>
            <Icon name="repost" size={20} />
            {repost.n > 0 && <span>{compact(repost.n)}</span>}
          </button>
          <button className="icon-btn icon-btn--sm" aria-label="Share" onClick={() => setShare(true)}>
            <Icon name="send" size={20} />
          </button>
          <span className="grow" />
          <button className={cx('icon-btn icon-btn--sm', saved && 't-accent')} aria-pressed={saved} aria-label={saved ? 'Unsave' : 'Save'} onClick={() => requireUser() && saveMut.mutate()}>
            <Icon name="bookmark-heart" size={21} />
          </button>
        </footer>
      </div>

      <Sheet open={menu} onClose={() => setMenu(false)} title="Post options">
        <div className="menu-list">
          <Link to={`/u/${post.author.username}`}>
            <Icon name="user" size={20} /> View profile · @{post.author.username}
          </Link>
          {post.community && (
            <Link to={`/discussion/${post.community.slug}`}>
              <Icon name="planet" size={20} /> View community · {post.community.name}
            </Link>
          )}
          {!detail && (
            <Link to={`/post/${post.id}`}>
              <Icon name="cards" size={20} /> Open discussion
            </Link>
          )}
          <button onClick={() => (setMenu(false), setShare(true))}>
            <Icon name="send" size={20} /> Share post
          </button>
          <button
            onClick={() => {
              void navigator.clipboard.writeText(absoluteUrl(`/post/${post.id}`));
              toast.show('Link copied', 'success');
              setMenu(false);
            }}
          >
            <Icon name="link" size={20} /> Copy link
          </button>
          {(isMine || user?.role === 'ADMIN') && (
            <button className="t-accent" disabled={deleteMut.isPending} onClick={() => deleteMut.mutate()}>
              <Icon name="trash" size={20} /> {deleteMut.isPending ? 'Deleting…' : 'Delete post'}
            </button>
          )}
        </div>
      </Sheet>
      <ShareSheet open={share} onClose={() => setShare(false)} post={post} />
    </article>
  );
});

/** External link shared with a post: domain + path, opens in a new tab without leaking the opener. */
function LinkCard({ url }: { url: string }) {
  let host = url;
  let path = '';
  try {
    const u = new URL(url);
    host = u.hostname.replace(/^www\./, '');
    path = (u.pathname + u.search).replace(/\/$/, '');
  } catch {
    /* shown as-is */
  }
  return (
    <a className="post__link-card" href={url} target="_blank" rel="noopener noreferrer nofollow">
      <span className="post__link-icon">
        <Icon name="globe" size={20} />
      </span>
      <span className="grow ellipsis">
        <b>{host}</b>
        {path && <span className="t-xs t-muted ellipsis" style={{ display: 'block' }}>{path}</span>}
      </span>
      <Icon name="chevron-right" size={18} />
    </a>
  );
}
