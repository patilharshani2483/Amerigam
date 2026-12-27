import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { postApi } from '../../api/endpoints';
import { PageHeader } from '../../components/common/PageHeader';
import { NotificationBell } from '../../components/navigation/NotificationBell';
import { CommentThread } from '../../components/comments/CommentThread';
import { ErrorState, Loader } from '../../components/common/States';
import { compact } from '../../utils/format';

/** One discussion on a post's board (screen "Comments"): its own comments, separate from the others. */
export default function PostTopicPage() {
  const { id = '', topicId = 'general' } = useParams();
  const topic = useQuery({ queryKey: ['post-topic', id, topicId], queryFn: () => postApi.topic(id, topicId) });
  const general = topicId === 'general';
  const t = topic.data;

  return (
    <div className="page board-page">
      <PageHeader back={`/post/${id}/discussion`} title="Discussion" variant="bold" right={<NotificationBell />} />
      {topic.isLoading && <Loader />}
      {topic.isError && <ErrorState error={topic.error} onRetry={() => void topic.refetch()} />}
      {t && (
        <>
          <div className="board-hero px">
            <div className="grow">
              <h2 className="display">{t.title}</h2>
              <p className="t-sm t-muted">
                {t.description ? `${t.description} · ` : ''}
                {compact(t.memberCount)} {t.memberCount === 1 ? 'member' : 'members'}
              </p>
            </div>
          </div>
          <CommentThread
            queryKey={general ? ['comments', 'post', id] : ['comments', 'post', id, topicId]}
            load={(c) => postApi.comments(id, c, general ? undefined : topicId)}
            submit={(v) => postApi.comment(id, { ...v, topicId: general ? undefined : topicId })}
            emptyTitle="No comments in this discussion yet"
          />
        </>
      )}
    </div>
  );
}
