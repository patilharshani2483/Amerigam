import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { postApi } from '../../api/endpoints';
import { PageHeader } from '../../components/common/PageHeader';
import { NotificationBell } from '../../components/navigation/NotificationBell';
import { PostCard } from '../../components/feed/PostCard';
import { CommentThread } from '../../components/comments/CommentThread';
import { ShareSheet } from '../../components/feed/ShareSheet';
import { ErrorState, Loader } from '../../components/common/States';
import { Divider } from '../../components/common/Divider';

/** Post detail + Comments screen. `?share=1` opens the Share Preview sheet. */
export default function PostPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const [share, setShare] = useState(params.get('share') === '1');
  const post = useQuery({ queryKey: ['post', id], queryFn: () => postApi.get(id) });

  return (
    <div className="page post-page">
      <PageHeader back title="Discussion" variant="bold" right={<NotificationBell />} />
      {post.isLoading && <Loader />}
      {post.isError && <ErrorState error={post.error} onRetry={() => void post.refetch()} />}
      {post.data && (
        <>
          <PostCard post={post.data} detail />
          <Divider variant={6} className="feed__divider" />
          <CommentThread queryKey={['comments', 'post', id]} load={(c) => postApi.comments(id, c)} submit={(v) => postApi.comment(id, v)} />
          <ShareSheet
            open={share}
            onClose={() => {
              setShare(false);
              if (params.get('share')) setParams({}, { replace: true });
            }}
            post={post.data}
          />
        </>
      )}
    </div>
  );
}
