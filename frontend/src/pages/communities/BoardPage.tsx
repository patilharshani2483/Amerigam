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

/** A discussion board's conversation (screen "Comments"). */
export default function BoardPage() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const board = useQuery({ queryKey: ['community', slug], queryFn: () => communityApi.get(slug) });

  const membership = useMutation({
    mutationFn: (): Promise<{ membership: string | null; memberCount: number }> => (board.data?.membership ? communityApi.leave(slug) : communityApi.join(slug)),
    onSuccess: (r) => {
      qc.setQueryData(['community', slug], { ...board.data!, membership: r.membership, memberCount: r.memberCount });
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
            {user && board.data.membership !== 'OWNER' && (
              <button className={board.data.membership ? 'btn btn--surface btn--sm' : 'btn btn--accent btn--sm'} onClick={() => membership.mutate()} disabled={membership.isPending}>
                {board.data.membership ? 'Joined' : 'Join'}
              </button>
            )}
          </div>
          <CommentThread queryKey={['comments', 'board', slug]} load={(c) => communityApi.comments(slug, c)} submit={(v) => communityApi.comment(slug, v)} emptyTitle="No messages on this board yet" />
        </>
      )}
    </div>
  );
}
