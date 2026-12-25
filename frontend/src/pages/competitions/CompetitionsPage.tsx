import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { competitionApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Icon } from '../../components/common/Icon';
import { PosterCard } from '../../components/competitions/PosterCard';
import { CompetitionPreviewSheet } from '../../components/competitions/CompetitionPreviewSheet';
import { CoverFlow } from '../../components/competitions/CoverFlow';
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States';
import { Reveal } from '../../components/animations/Reveal';
import { cx } from '../../utils/format';

/** Competition Home: 3-column poster wall. Trophy → Predict, bookmark → saved filter. */
export default function CompetitionsPage() {
  const [preview, setPreview] = useState<string | null>(null);
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const saved = params.get('saved') === '1';
  const category = params.get('category') ?? '';
  const list = useQuery({ queryKey: ['competitions', { saved, category }], queryFn: () => competitionApi.list({ saved, category: category || undefined }) });
  const cats = useQuery({ queryKey: ['categories'], queryFn: competitionApi.categories, staleTime: Infinity });

  const set = (next: Record<string, string>) => {
    const p: Record<string, string> = {};
    if (saved) p.saved = '1';
    if (category) p.category = category;
    Object.assign(p, next);
    Object.keys(p).forEach((k) => !p[k] && delete p[k]);
    setParams(p);
  };

  return (
    <div className="page competitions">
      <PageHeader
        title="Competition"
        left={
          <Link to="/predict" className="icon-btn" aria-label="Predictions">
            <Icon name="trophy" size={30} stroke={1.5} />
          </Link>
        }
        right={
          user ? (
            <button className={cx('icon-btn', saved && 't-accent')} aria-pressed={saved} aria-label={saved ? 'Show all competitions' : 'Show saved competitions'} onClick={() => set({ saved: saved ? '' : '1' })}>
              <Icon name={saved ? 'bookmark-fill' : 'bookmark'} size={28} stroke={1.5} />
            </button>
          ) : null
        }
      />
      <div className="cat-chips no-scrollbar px">
        <button className={cx('chip', !category && 'is-active')} onClick={() => set({ category: '' })}>
          All
        </button>
        {(cats.data ?? []).map((c) => (
          <button key={c} className={cx('chip', category === c && 'is-active')} onClick={() => set({ category: c })}>
            {c}
          </button>
        ))}
      </div>
      <div className="poster-wall px">
        {list.isLoading && Array.from({ length: 9 }, (_, i) => <Skeleton key={i} h={0} r={22} />)}
      </div>
      {list.isError && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
      {list.isSuccess && list.data.length === 0 && (
        <EmptyState icon={saved ? 'bookmark' : 'trophy'} title={saved ? 'No saved competitions' : 'No competitions here yet'}>
          {saved ? 'Tap “Save it for later” on any competition to keep it here.' : 'Check back soon.'}
        </EmptyState>
      )}
      {list.data && !saved && !category && list.data.length >= 3 && <CoverFlow items={list.data.slice(0, 7)} />}
      {list.data && list.data.length > 0 && (
        <div className="poster-wall px">
          {list.data.map((c, i) => (
            <Reveal key={c.id} delay={i < 9 ? i * 0.03 : 0}>
              <PosterCard competition={c} eager={i < 6} onPreview={setPreview} />
            </Reveal>
          ))}
        </div>
      )}
      <CompetitionPreviewSheet slug={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
