import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { userApi } from '../../api/endpoints';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState, ErrorState, Loader } from '../../components/common/States';
import { PostCard } from '../../components/feed/PostCard';
import { PosterCard } from '../../components/competitions/PosterCard';
import { SmartImage } from '../../components/common/SmartImage';
import { cx } from '../../utils/format';

/** What an empty tab says, and where to go to find something worth saving. */
const SAVED_HINT = {
  posts: { text: 'Tap the bookmark on any post to keep it here.', cta: 'Browse posts', to: '/' },
  competitions: { text: 'Save a competition to find it again quickly.', cta: 'See competitions', to: '/competitions' },
  headlines: { text: 'Bookmark a headline on Home to watch it later.', cta: 'Go to headlines', to: '/' },
} as const;

export default function SavedPage() {
  const q = useQuery({ queryKey: ['saved'], queryFn: userApi.saved });
  const [tab, setTab] = useState<'posts' | 'competitions' | 'headlines'>('posts');
  const d = q.data;
  return (
    <div className="page">
      <PageHeader back title="Saved" variant="bold" />
      <div className="mail-filters px">
        {(['posts', 'competitions', 'headlines'] as const).map((t) => (
          <button key={t} className={cx('chip', tab === t && 'is-active')} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)} {d ? `(${d[t].length})` : ''}
          </button>
        ))}
      </div>
      {q.isLoading && <Loader />}
      {q.isError && <ErrorState error={q.error} />}
      {d && d[tab].length === 0 && (
        <EmptyState
          icon="bookmark"
          title={`No saved ${tab}`}
          action={
            <Link to={SAVED_HINT[tab].to} className="btn btn--accent btn--sm">
              {SAVED_HINT[tab].cta}
            </Link>
          }
        >
          {SAVED_HINT[tab].text}
        </EmptyState>
      )}
      {d && tab === 'posts' && d.posts.map((p) => <PostCard key={p.id} post={p} />)}
      {d && tab === 'competitions' && (
        <div className="poster-wall px">
          {d.competitions.map((c) => (
            <PosterCard key={c.id} competition={{ ...c, saved: true, tags: [], gallery: [] }} />
          ))}
        </div>
      )}
      {d && tab === 'headlines' && (
        <div className="px stack gap-3">
          {d.headlines.map((h) => (
            <div key={h.id} className="card row gap-3" style={{ padding: 12 }}>
              <SmartImage src={h.imageUrl} alt="" style={{ width: 96, height: 64, borderRadius: 14, flex: 'none' }} />
              <div>
                <b>{h.title}</b>
                <p className="t-sm t-muted">{h.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
