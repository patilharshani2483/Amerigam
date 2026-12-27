import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { communityApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { NotificationBell } from '../../components/navigation/NotificationBell';
import { CommentThread } from '../../components/comments/CommentThread';
import { ErrorState, Loader } from '../../components/common/States';
import { SmartImage } from '../../components/common/SmartImage';
import { compact } from '../../utils/format';
import { Icon } from '../../components/common/Icon';
import { InviteSheet } from '../../components/communities/InviteSheet';

/** A discussion board's conversation (screen "Comments"). */
export default function BoardPage() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const board = useQuery({ queryKey: ['community', slug], queryFn: () => communityApi.get(slug) });
  const [inviting, setInviting] = useState(false);

  const membership = useMutation({
    mutationFn: (): Promise<{ membership: string | null; memberCount: number }> => (board.data?.membership ? communityApi.leave(slug) : communityApi.join(slug)),
    onSuccess: (r) => {
      qc.setQueryData(['community', slug], { ...board.data!, membership: r.membership, memberCount: r.memberCount, invited: false });
      toast.show(r.membership ? `You joined ${board.data!.name}` : `You left ${board.data!.name}`, 'success');
      void qc.invalidateQueries({ queryKey: ['communities'] });
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });

  return (
    <div className="page board-page">
      <PageHeader back="/discussion" title="Discussion" variant="bold" right={<NotificationBell />} />
      {board.isLoading && <Loader />}
      {board.isError && <ErrorState error={board.error} onRetry={() => void board.refetch()} />}
      {board.data && (
        <>
          <div className="board-hero px">
            {board.data.iconUrl && <SmartImage src={board.data.iconUrl} alt="" className="board-hero__icon" />}
            <div className="grow">
              <h2 className="display">{board.data.name}</h2>
              <p className="t-sm t-muted">
                {board.data.topic} · {compact(board.data.memberCount)} members
              </p>
            </div>
            {/* boards are invite-only: members can invite; others need an invitation to join */}
            {user && board.data.membership && (
              <button type="button" className="btn btn--surface btn--sm board-hero__invite" onClick={() => setInviting(true)} aria-label="Invite people">
                <Icon name="user-plus" size={16} /> <span className="board-hero__invite-label">Invite</span>
              </button>
            )}
            {user && board.data.membership === 'MEMBER' && (
              <button className="btn btn--surface btn--sm" onClick={() => membership.mutate()} disabled={membership.isPending} title="Leave this board">
                Joined
              </button>
            )}
            {user && !board.data.membership && board.data.invited && (
              <button className="btn btn--accent btn--sm" onClick={() => membership.mutate()} disabled={membership.isPending}>
                Accept invite
              </button>
            )}
            {!board.data.membership && !board.data.invited && (
              <span className="board-hero__lock" title="Ask a member to invite you">
                <Icon name="lock" size={14} /> Invite only
              </span>
            )}
          </div>
          <CommentThread queryKey={['comments', 'board', slug]} load={(c) => communityApi.comments(slug, c)} submit={(v) => communityApi.comment(slug, v)}
            emptyTitle="No messages on this board yet"
            lockedNote={board.data.membership ? undefined : board.data.invited ? 'Accept the invitation above to join the conversation.' : 'This board is invite-only. Ask a member to invite you.'}
          />
          {board.data.membership && <InviteSheet open={inviting} onClose={() => setInviting(false)} slug={slug} name={board.data.name} />}
        </>
      )}
    </div>
  );
}
