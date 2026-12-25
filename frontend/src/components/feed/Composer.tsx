import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { postApi, userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Sheet } from '../common/Sheet';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { MentionField } from '../common/MentionField';
import { cx } from '../../utils/format';

const MAX = 2000;

const isHttpUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * New post: text with @mentions, an image or animated GIF, an optional external link,
 * full-width or side layout, and an optional discussion board to post into.
 */
export function Composer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [content, setContent] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [layout, setLayout] = useState<'FULL' | 'SIDE'>('FULL');
  const [showLink, setShowLink] = useState(false);
  const [link, setLink] = useState('');
  const [communityId, setCommunityId] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const gifRef = useRef<HTMLInputElement>(null);

  const boards = useQuery({
    queryKey: ['profile-communities', user?.username],
    queryFn: () => userApi.communities(user!.username),
    enabled: open && !!user,
  });

  useEffect(() => {
    if (!image) return setPreview(null);
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  useEffect(() => {
    if (open && !user) {
      onClose();
      navigate('/login');
    }
  }, [open, user, onClose, navigate]);

  const reset = () => {
    setContent('');
    setImage(null);
    setLayout('FULL');
    setLink('');
    setShowLink(false);
    setCommunityId('');
    setError('');
  };

  const linkValue = link.trim();
  const linkInvalid = !!linkValue && !isHttpUrl(linkValue);
  const canPost = (!!content.trim() || !!image || (!!linkValue && !linkInvalid)) && !linkInvalid;

  const create = useMutation({
    mutationFn: () =>
      postApi.create({ content: content.trim(), layout, image, linkUrl: linkValue || undefined, communityId: communityId || undefined }),
    onSuccess: (post) => {
      toast.show(post.community ? `Posted in ${post.community.name}` : 'Posted to Amerigam', 'success');
      reset();
      onClose();
      void qc.invalidateQueries({ queryKey: ['feed'] });
      void qc.invalidateQueries({ queryKey: ['profile'] });
      navigate(`/post/${post.id}`);
    },
    onError: (e) => setError(e instanceof ApiError ? (e.field('linkUrl') ?? e.message) : 'Could not publish'),
  });

  const pick = (f: File | undefined, gifOnly = false) => {
    if (!f) return;
    if (gifOnly && f.type !== 'image/gif') return setError('Choose an animated GIF');
    if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) return setError('Choose a JPG, PNG, WebP or GIF image');
    if (f.size > 5 * 1024 * 1024) return setError('Image must be 5 MB or smaller');
    setError('');
    setImage(f);
  };

  if (!user) return null;
  return (
    <Sheet open={open} onClose={onClose} title="New post">
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (linkInvalid) return setError('Enter a full link starting with https://');
          if (!canPost) return setError('Write something, or add an image or a link');
          create.mutate();
        }}
      >
        <div className="row gap-3" style={{ alignItems: 'flex-start' }}>
          <Avatar src={user.avatarUrl} name={user.displayName} size={46} />
          <MentionField
            multiline
            className="composer__text"
            placeholder="What’s happening? Type @ to mention someone"
            value={content}
            onValueChange={setContent}
            maxLength={MAX}
            autoFocus
            aria-label="Post text"
          />
        </div>

        {preview && (
          <div className="composer__preview">
            <img src={preview} alt="Selected" />
            {image?.type === 'image/gif' && <span className="composer__gif-tag">GIF</span>}
            <button type="button" className="icon-btn icon-btn--sm glass" onClick={() => setImage(null)} aria-label="Remove image">
              <Icon name="close" size={18} />
            </button>
          </div>
        )}
        {preview && (
          <div className="segmented" role="radiogroup" aria-label="Image layout">
            {(['FULL', 'SIDE'] as const).map((l) => (
              <button type="button" key={l} role="radio" aria-checked={layout === l} className={cx(layout === l && 'is-active')} onClick={() => setLayout(l)}>
                {l === 'FULL' ? 'Full width' : 'Image beside text'}
              </button>
            ))}
          </div>
        )}

        {showLink && (
          <label className="composer__link">
            <Icon name="link" size={18} />
            <input
              type="url"
              inputMode="url"
              placeholder="https://"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              aria-label="Link to share"
              aria-invalid={linkInvalid}
              autoFocus
            />
            <button type="button" className="icon-btn icon-btn--sm" aria-label="Remove link" onClick={() => (setLink(''), setShowLink(false))}>
              <Icon name="close" size={16} />
            </button>
          </label>
        )}

        {(boards.data?.length ?? 0) > 0 && (
          <label className="composer__board">
            <Icon name="planet" size={18} />
            <select value={communityId} onChange={(e) => setCommunityId(e.target.value)} aria-label="Post to">
              <option value="">Everyone (main feed)</option>
              {boards.data!.map((b) => (
                <option key={b.id} value={b.id}>
                  Board · {b.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {error && <p className="field__error">{error}</p>}
        <div className="composer__bar">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
          <input ref={gifRef} type="file" accept="image/gif" hidden onChange={(e) => (pick(e.target.files?.[0], true), (e.target.value = ''))} />
          <button type="button" className="icon-btn" onClick={() => fileRef.current?.click()} aria-label="Add image" title="Image">
            <Icon name="image" />
          </button>
          <button type="button" className="icon-btn" onClick={() => gifRef.current?.click()} aria-label="Add GIF" title="GIF">
            <Icon name="gif" />
          </button>
          <button type="button" className={cx('icon-btn', showLink && 't-accent')} onClick={() => setShowLink(true)} aria-label="Add link" title="Link">
            <Icon name="link" />
          </button>
          <span className={cx('t-xs', content.length > MAX - 100 ? 't-accent' : 't-muted')}>
            {content.length}/{MAX}
          </span>
          <span className="grow" />
          <button className="btn btn--accent" disabled={create.isPending || !canPost}>
            {create.isPending ? <span className="spinner spinner--sm" /> : 'Post'}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
