import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { headlineApi, postApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Headline } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { HeadlineStage } from '../../components/headlines/HeadlineStage';
import { HeadlineTicker } from '../../components/headlines/HeadlineTicker';
import { HeadlineViewer } from '../../components/headlines/HeadlineViewer';
import { PostCard } from '../../components/feed/PostCard';
import { NotificationBell } from '../../components/navigation/NotificationBell';
import { useScrollDirection } from '../../hooks/useScrollDirection';
import { useBlurredArt } from '../../utils/blurArt';
import { LogoMark } from '../../components/common/Logo';
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States';
import { Divider } from '../../components/common/Divider';
import { cx } from '../../utils/format';
import { AnimatePresence, motion } from 'framer-motion';
import { liveBus, type NewPostDetail } from '../../realtime/live';
import { Icon } from '../../components/common/Icon';
import { webpOf } from '../../components/common/SmartImage';
import { TrendingRow } from '../../components/competitions/TrendingRow';

/** Screens: Home Page with Headline (1–3) and Home Page with Post. */
export default function HomePage() {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState<Headline | null>(null);
  const [tickerOn, setTickerOn] = useState(false);
  const tickerRef = useRef(false);
  const feedRef = useRef<HTMLDivElement>(null);
  // ambient backdrop: the page glows with the colours of the headline in front, fading as you scroll
  const ambientRef = useRef<HTMLDivElement>(null);
  const [frontArt, setFrontArt] = useState<Headline | null>(null);
  // Reading the feed: the logo row slides away while scrolling down, the headline strip stays.
  const dir = useScrollDirection();

  const headlines = useQuery({ queryKey: ['headlines'], queryFn: headlineApi.list });
  const feed = useInfiniteQuery({
    queryKey: ['feed'],
    queryFn: ({ pageParam }) => postApi.feed(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const posts = useMemo(() => feed.data?.pages.flatMap((p) => p.items) ?? [], [feed.data]);

  const save = useMutation({
    mutationFn: (h: Headline) => headlineApi.toggleSave(h.id),
    onSuccess: (r, h) => {
      qc.setQueryData<Headline[]>(['headlines'], (list) => list?.map((x) => (x.id === h.id ? { ...x, saved: r.saved } : x)));
      setOpen((o) => (o && o.id === h.id ? { ...o, saved: r.saved } : o));
      toast.show(r.saved ? 'Headline saved' : 'Removed from saved', 'success');
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });
  const toggleSave = useCallback((h: Headline) => (user ? save.mutate(h) : navigate('/login')), [user, save, navigate]);

  // Morph progress → ticker visibility and feed fade-in (written to style to avoid re-rendering the feed).
  const onProgress = useCallback((p: number) => {
    const on = p >= 1;
    if (on !== tickerRef.current) {
      tickerRef.current = on;
      setTickerOn(on);
    }
    if (feedRef.current) feedRef.current.style.opacity = String(Math.min(1, 0.7 + p));
    if (ambientRef.current) {
      const o = Math.max(0, 1 - p * 1.3);
      ambientRef.current.style.opacity = String(o);
      // fully faded: stop painting the glow at all while reading the feed
      ambientRef.current.style.visibility = o === 0 ? 'hidden' : 'visible';
    }
  }, []);

  const hasHeadlines = (headlines.data?.length ?? 0) > 0;

  // Live: posts published by others while you read collect in a pill instead of shifting the feed.
  const [fresh, setFresh] = useState<string[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const { postId } = (e as CustomEvent<NewPostDetail>).detail;
      setFresh((f) => (f.includes(postId) ? f : [...f, postId]));
    };
    liveBus.addEventListener('post:new', on);
    return () => liveBus.removeEventListener('post:new', on);
  }, []);
  const showFresh = async () => {
    setFresh([]);
    await qc.resetQueries({ queryKey: ['feed'] });
    const top = feedRef.current ? feedRef.current.getBoundingClientRect().top + window.scrollY - 140 : 0;
    window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
  };

  // Infinite scroll sentinel
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
    }, { rootMargin: '1400px' }); // fetch the next page well before the end, so scrolling never waits
    io.observe(el);
    return () => io.disconnect();
  }, [feed]);

  return (
    <div className="page home">
      <div ref={ambientRef} className="home-ambient" aria-hidden>
        <AnimatePresence initial={false}>
          {frontArt && <AmbientLayer key={frontArt.id} src={webpOf(frontArt.imageUrl) ?? frontArt.imageUrl} />}
        </AnimatePresence>
      </div>
      <header className={cx('home-head', tickerOn && 'is-condensed', tickerOn && dir === 'down' && 'is-tucked')}>
        <div className="home-head__bar">
          <button className="home-head__logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to headlines">
            <LogoMark size={44} />
          </button>
          <span className="wordmark display">amerigam</span>
          <div className="home-head__actions">
            <NotificationBell />
          </div>
        </div>
        <div className="home-head__ticker">{hasHeadlines && <HeadlineTicker headlines={headlines.data!} visible={tickerOn} onOpen={setOpen} />}</div>
      </header>

      {headlines.isLoading && (
        <div className="px" style={{ paddingTop: 80 }}>
          <Skeleton h={340} r={44} />
        </div>
      )}
      {hasHeadlines && <HeadlineStage headlines={headlines.data!} onOpen={setOpen} onToggleSave={toggleSave} onProgress={onProgress} onFrontChange={setFrontArt} />}

      <div ref={feedRef} className="feed" style={{ opacity: hasHeadlines ? 0.7 : 1 }}>
        {feed.isLoading && (
          <div className="stack gap-4 px">
            {[0, 1].map((i) => (
              <div key={i} className="row gap-3" style={{ alignItems: 'flex-start' }}>
                <Skeleton h={58} w={58} r={999} />
                <div className="grow stack gap-2">
                  <Skeleton h={18} w="50%" />
                  <Skeleton h={60} />
                  <Skeleton h={180} r={30} />
                </div>
              </div>
            ))}
          </div>
        )}
        {hasHeadlines && <TrendingRow />}
        {feed.isError && <ErrorState error={feed.error} onRetry={() => void feed.refetch()} />}
        {feed.isSuccess && posts.length === 0 && <EmptyState icon="home" title="Your feed is quiet">Follow people or create the first post with the + button.</EmptyState>}
        {posts.map((post, i) => (
          // rises in as it enters the screen: a CSS scroll-driven animation (runs off the main thread)
          <div key={post.id} className="feed-item">
            <PostCard post={post} />
            {i < posts.length - 1 && <Divider variant={i % 2 ? 6 : 5} className="feed__divider" />}
          </div>
        ))}
        <div ref={sentinel} />
        {feed.isFetchingNextPage && (
          <div className="row gap-3 px feed__loading" style={{ alignItems: 'flex-start', paddingTop: 20 }} aria-label="Loading more posts">
            <Skeleton h={58} w={58} r={999} />
            <div className="grow stack gap-2">
              <Skeleton h={18} w="50%" />
              <Skeleton h={48} />
              <Skeleton h={200} r={30} />
            </div>
          </div>
        )}
        {feed.isSuccess && !feed.hasNextPage && posts.length > 0 && <p className="t-center t-xs t-faint" style={{ padding: 24 }}>You’re all caught up</p>}
      </div>

      <AnimatePresence>
        {fresh.length > 0 && (tickerOn || !hasHeadlines) && (
          <motion.button
            className="fresh-pill"
            onClick={() => void showFresh()}
            initial={{ opacity: 0, y: -16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          >
            <Icon name="chevron-down" size={16} style={{ transform: 'rotate(180deg)' }} />
            {fresh.length} new post{fresh.length > 1 ? 's' : ''}
          </motion.button>
        )}
      </AnimatePresence>

      <HeadlineViewer headline={open} onClose={() => setOpen(null)} onToggleSave={toggleSave} />
    </div>
  );
}

/** The page glow behind the headline deck: a pre-blurred copy of the front headline's art (no live filter). */
function AmbientLayer({ src }: { src: string | null | undefined }) {
  const art = useBlurredArt(src, 'saturate(1.6) brightness(0.75)');
  const bg = art.url ?? (art.failed ? src : null);
  if (!bg) return null;
  return (
    <motion.span
      className={cx('home-ambient__layer', art.failed && 'home-ambient__layer--live')}
      style={{ backgroundImage: `url("${bg}")` }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.1, ease: 'easeInOut' }}
    />
  );
}
