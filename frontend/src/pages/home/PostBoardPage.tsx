import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { postApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { PostTopic } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { NotificationBell } from '../../components/navigation/NotificationBell';
import { Icon } from '../../components/common/Icon';
import { TextField } from '../../components/common/Field';
import { ErrorState, Skeleton } from '../../components/common/States';
import { TiltCard } from '../../components/animations/TiltCard';
import { Reveal } from '../../components/animations/Reveal';
import { compact } from '../../utils/format';

const members = (n: number) => `${compact(n)} ${n === 1 ? 'member' : 'members'}`;

/**
 * A post's discussion board (screen "Discussion board"): tapping Comment on a post opens it. Each
 * tile is a separate discussion about the post with its own comments; + starts a new one.
 */
export default function PostBoardPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const board = useQuery({ queryKey: ['post-topics', id], queryFn: () => postApi.topics(id) });

  const list = board.data ?? [];
  const top = list.slice(0, 2);
  const rows = list.slice(2, 5);
  const grid = list.slice(5);
  const to = (t: PostTopic) => `/post/${id}/discussion/${t.id}`;

  return (
    <div className="page discussion">
      <PageHeader back title="Discussion" variant="bold" right={<NotificationBell />} />
      <div className="px">
        <div className="section-head">
          <h2>Top Boards</h2>
          <Link to={`/post/${id}`} className="t-muted t-sm">
            View post
          </Link>
        </div>
        {board.isLoading && (
          <div className="board-grid">
            {[0, 1].map((i) => (
              <Skeleton key={i} h={180} r={40} />
            ))}
          </div>
        )}
        {board.isError && <ErrorState error={board.error} onRetry={() => void board.refetch()} />}

        <div className="board-grid">
          {top.map((t, i) => (
            <TopicTile key={t.id} topic={t} to={to(t)} index={i} />
          ))}
        </div>
        {rows.length > 0 && (
          <div className="board-rows">
            {rows.map((t, i) => (
              <Reveal key={t.id} delay={i * 0.05}>
                <Link to={to(t)} className="board-row">
                  <strong className="ellipsis">{t.title}</strong>
                  <span className="ellipsis">{t.description || members(t.memberCount)}</span>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
        {!creating && grid.length > 0 && (
          <div className="board-grid">
            {grid.map((t, i) => (
              <TopicTile key={t.id} topic={t} to={to(t)} index={i} />
            ))}
          </div>
        )}
        {board.isSuccess && list.length < 2 && <p className="t-sm t-muted post-board__hint">Start a discussion about this post with the + button.</p>}
      </div>

      <AnimatePresence>{creating && <CreateTopicPanel postId={id} onClose={() => setCreating(false)} />}</AnimatePresence>

      {!creating && (
        <motion.button
          className="fab"
          aria-label="Start a discussion"
          whileHover={{ scale: 1.06, rotate: 90 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => (user ? setCreating(true) : navigate('/login'))}
        >
          <Icon name="plus" size={40} stroke={1.6} />
        </motion.button>
      )}
    </div>
  );
}

function TopicTile({ topic, to, index }: { topic: PostTopic; to: string; index: number }) {
  return (
    <Reveal delay={index * 0.06}>
      <TiltCard className="board-tile" max={7}>
        <Link to={to} className="board-tile__link">
          <strong>{topic.title}</strong>
          <span className="board-tile__desc">{topic.description}</span>
          <span className="board-tile__members">{members(topic.memberCount)}</span>
        </Link>
      </TiltCard>
    </Reveal>
  );
}

/** Bottom panel (as on the boards screen): discussion title + a short line about it, Create. */
function CreateTopicPanel({ postId, onClose }: { postId: string; onClose: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [err, setErr] = useState<ApiError | null>(null);

  const create = useMutation({
    mutationFn: () => postApi.createTopic(postId, { title, description }),
    onSuccess: (t) => {
      toast.show(`“${t.title}” started`, 'success');
      void qc.invalidateQueries({ queryKey: ['post-topics', postId] });
      navigate(`/post/${postId}/discussion/${t.id}`);
    },
    onError: (e) => setErr(e instanceof ApiError ? e : null),
  });

  return (
    <motion.form
      className="create-board"
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      onSubmit={(e) => {
        e.preventDefault();
        setErr(null);
        create.mutate();
      }}
    >
      <button type="button" className="icon-btn icon-btn--sm create-board__close" onClick={onClose} aria-label="Close">
        <Icon name="close" size={20} />
      </button>
      <TextField variant="outline" label="Discussion title" placeholder="Write Discussion Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} error={err?.field('title')} autoFocus />
      <TextField variant="outline" label="About" placeholder="What is it about? (optional)" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={160} error={err?.field('description')} />
      {err && !err.details && <p className="field__error">{err.message}</p>}
      <div className="create-board__bar post-board__bar">
        <button className="btn btn--accent create-board__submit" disabled={create.isPending || title.trim().length < 3}>
          {create.isPending ? <span className="spinner spinner--sm" /> : 'Create'}
        </button>
      </div>
    </motion.form>
  );
}
