import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { communityApi, userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Community } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { NotificationBell } from '../../components/navigation/NotificationBell';
import { Icon } from '../../components/common/Icon';
import { SelectField, TextField } from '../../components/common/Field';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States';
import { TiltCard } from '../../components/animations/TiltCard';
import { Reveal } from '../../components/animations/Reveal';
import { useDebounce } from '../../hooks/useDebounce';
import { compact, cx } from '../../utils/format';

const members = (n: number) => `${compact(n)} ${n === 1 ? 'member' : 'members'}`;

/** Discussion board (screens "Discussion board" and "Discussion board-1" with the create panel). */
export default function DiscussionPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const boards = useQuery({ queryKey: ['communities'], queryFn: () => communityApi.list() });

  const list = boards.data ?? [];
  const top = list.filter((b) => b.featured).slice(0, 2);
  const rest = list.filter((b) => !top.includes(b));
  const rows = rest.slice(0, 3);
  const grid = showAll ? rest.slice(3) : rest.slice(3, 7);

  return (
    <div className="page discussion">
      <PageHeader back title="Discussion" variant="bold" right={<NotificationBell />} />
      <div className="px">
        <div className="section-head">
          <h2>Top Boards</h2>
          <button className="t-muted t-sm" onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Show less' : 'View all'}
          </button>
        </div>
        {boards.isLoading && (
          <div className="board-grid">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} h={180} r={40} />
            ))}
          </div>
        )}
        {boards.isError && <ErrorState error={boards.error} onRetry={() => void boards.refetch()} />}
        {boards.isSuccess && list.length === 0 && <EmptyState icon="cards" title="No boards yet">Create the first discussion board with the + button.</EmptyState>}

        <div className="board-grid">
          {top.map((b, i) => (
            <BoardTile key={b.id} board={b} index={i} />
          ))}
        </div>
        <div className="board-rows">
          {rows.map((b, i) => (
            <Reveal key={b.id} delay={i * 0.05}>
              <Link to={`/discussion/${b.slug}`} className="board-row">
                <strong>{b.name}</strong>
                <span className="ellipsis">{b.description}</span>
              </Link>
            </Reveal>
          ))}
        </div>
        <AnimatePresence initial={false}>
          {!creating && (
            <motion.div className="board-grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: 20 }}>
              {grid.map((b, i) => (
                <BoardTile key={b.id} board={b} index={i} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>{creating && <CreateBoardPanel onClose={() => setCreating(false)} />}</AnimatePresence>

      {!creating && (
        <motion.button
          className="fab"
          aria-label="Create a board"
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

function BoardTile({ board, index }: { board: Community; index: number }) {
  return (
    <Reveal delay={index * 0.06}>
      <TiltCard className="board-tile" max={7}>
        <Link to={`/discussion/${board.slug}`} className="board-tile__link">
          <strong>{board.name}</strong>
          <span className="board-tile__desc">{board.description}</span>
          <span className="board-tile__members">{members(board.memberCount)}</span>
        </Link>
      </TiltCard>
    </Reveal>
  );
}

/** Bottom panel from "Discussion board-1": board name, topic, invite someone, Create. */
function CreateBoardPanel({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [inviting, setInviting] = useState(false);
  const [invite, setInvite] = useState<{ username: string; displayName: string; avatarUrl: string | null }[]>([]);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [err, setErr] = useState<ApiError | null>(null);
  const topics = useQuery({ queryKey: ['topics'], queryFn: communityApi.topics, staleTime: Infinity });
  const people = useQuery({ queryKey: ['contacts', dq], queryFn: () => userApi.contacts(dq), enabled: inviting });

  const create = useMutation({
    mutationFn: () => communityApi.create({ name, topic, invite: invite.map((i) => i.username) }),
    onSuccess: (b) => {
      toast.show(`“${b.name}” created${invite.length ? ` · ${invite.length} invited` : ''}`, 'success');
      void qc.invalidateQueries({ queryKey: ['communities'] });
      navigate(`/discussion/${b.slug}`);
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
      <TextField variant="outline" label="Board name" placeholder="Write Board Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} error={err?.field('name')} autoFocus />
      <SelectField
        className="select--outline"
        label="Topic"
        placeholder="Select Topic"
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        options={(topics.data ?? []).map((t) => ({ value: t, label: t }))}
        error={err?.field('topic')}
      />
      {inviting && (
        <div className="invite">
          <input className="input" placeholder="Search people to invite" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" autoFocus />
          <div className="invite__list no-scrollbar">
            {(people.data ?? []).map((p) => {
              const on = invite.some((i) => i.username === p.username);
              return (
                <button
                  type="button"
                  key={p.id}
                  className={cx('invite__person', on && 'is-on')}
                  onClick={() => setInvite((list) => (on ? list.filter((i) => i.username !== p.username) : [...list, p]))}
                >
                  <Avatar src={p.avatarUrl} name={p.displayName} size={40} />
                  <span className="ellipsis">{p.displayName}</span>
                  {on && <Icon name="check" size={14} stroke={2.6} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {err && !err.details && <p className="field__error">{err.message}</p>}
      <div className="create-board__bar">
        <button type="button" className="create-board__invite" onClick={() => setInviting((v) => !v)}>
          <span className="create-board__invite-icon">
            <Icon name="user-plus" size={34} stroke={1.2} />
            {invite.length > 0 && <span className="badge-dot">{invite.length}</span>}
          </span>
          Invite someone
        </button>
        <button className="btn btn--accent create-board__submit" disabled={create.isPending || name.trim().length < 3 || !topic}>
          {create.isPending ? <span className="spinner spinner--sm" /> : 'Create'}
        </button>
      </div>
    </motion.form>
  );
}
