import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { competitionApi, searchApi, userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Post, SearchPerson, SearchResults } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { Icon } from '../../components/common/Icon';
import { Avatar } from '../../components/common/Avatar';
import { SmartImage } from '../../components/common/SmartImage';
import { UserName } from '../../components/common/UserName';
import { VerifiedBadge } from '../../components/common/VerifiedBadge';
import { EmptyState, ErrorState, Skeleton } from '../../components/common/States';
import { Reveal } from '../../components/animations/Reveal';
import { TiltCard } from '../../components/animations/TiltCard';
import { compact, cx } from '../../utils/format';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'person', label: 'Person' },
  { id: 'post', label: 'Post' },
  { id: 'competition', label: 'Competition' },
] as const;

/** Screens: Search Home (discovery) and Search all (results with tabs). */
export default function SearchPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const type = (params.get('type') ?? 'all') as (typeof TABS)[number]['id'];
  const [text, setText] = useState(q);
  const [focused, setFocused] = useState(false);
  const dText = useDebounce(text, 220);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setText(q), [q]);
  useEffect(() => {
    const t = dText.trim();
    if (t !== q) setParams(t ? { q: t, type } : {}, { replace: true });
  }, [dText]); // eslint-disable-line react-hooks/exhaustive-deps

  const discover = useQuery({ queryKey: ['discover'], queryFn: searchApi.discover, enabled: !q });
  const results = useQuery({ queryKey: ['search', q, type], queryFn: () => searchApi.search(q, type), enabled: !!q, placeholderData: (p) => p });
  const suggestions = useQuery({ queryKey: ['suggest', dText], queryFn: () => searchApi.suggestions(dText), enabled: focused && dText.trim().length > 0 });
  const recent = useQuery({ queryKey: ['recent-searches'], queryFn: searchApi.recent, enabled: !!user && focused && !text });
  const clear = useMutation({ mutationFn: searchApi.clearRecent, onSuccess: () => qc.setQueryData(['recent-searches'], []) });

  const typing = text.trim().length > 0;
  const showDropdown = focused && (typing || (recent.data?.length ?? 0) > 0);
  const sugg = suggestions.data ?? [];
  const [active, setActive] = useState(-1);
  useEffect(() => setActive(-1), [dText]);

  return (
    <div className="page search">
      <div className="search-bar-wrap">
        <form
          className="search-bar"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setParams(text.trim() ? { q: text.trim(), type } : {});
            inputRef.current?.blur();
          }}
        >
          <Icon name="search" size={24} className="t-muted" />
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setFocused(true)}
            onKeyDown={(e) => {
              if (!typing || !sugg.length) return;
              if (e.key === 'ArrowDown') (e.preventDefault(), setActive((i) => (i + 1) % sugg.length));
              else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((i) => (i <= 0 ? sugg.length - 1 : i - 1)));
              else if (e.key === 'Enter' && active >= 0) (e.preventDefault(), navigate(sugg[active].href));
              else if (e.key === 'Escape') inputRef.current?.blur();
            }}
            role="combobox"
            aria-expanded={showDropdown}
            aria-autocomplete="list"
            onBlur={() => window.setTimeout(() => setFocused(false), 150)}
            placeholder="Search"
            aria-label="Search Amerigam"
            enterKeyHint="search"
          />
          {text && (
            <button type="button" className="icon-btn icon-btn--sm" onClick={() => { setText(''); setParams({}); }} aria-label="Clear search">
              <Icon name="close" size={18} />
            </button>
          )}
        </form>
        <AnimatePresence>
          {showDropdown && (
            <motion.ul className="search-drop glass" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
              {typing
                ? (
                  <>
                    {(suggestions.isLoading || dText !== text) && sugg.length === 0 && (
                      <li className="search-drop__state">
                        <span className="spinner spinner--sm" /> Searching…
                      </li>
                    )}
                    {suggestions.isError && <li className="search-drop__state t-accent">Couldn’t load suggestions. Press Enter to search.</li>}
                    {suggestions.isSuccess && dText === text && sugg.length === 0 && (
                      <li className="search-drop__state">No matches for “{text.trim()}”. Press Enter to search posts.</li>
                    )}
                    {sugg.map((s, i) => (
                      <motion.li
                        key={s.href}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.03, duration: 0.18 }}
                      >
                        {(i === 0 || sugg[i - 1].kind !== s.kind) && (
                          <span className="search-drop__group">{s.kind === 'person' ? 'People' : s.kind === 'competition' ? 'Competitions' : 'Communities'}</span>
                        )}
                        <button className={cx(i === active && 'is-active')} onMouseEnter={() => setActive(i)} onMouseDown={() => navigate(s.href)}>
                          {s.kind === 'person' ? (
                            <Avatar src={s.imageUrl} name={s.label} size={34} />
                          ) : s.imageUrl ? (
                            <SmartImage src={s.imageUrl} alt="" className={cx('search-drop__thumb', s.kind === 'competition' && 'is-poster')} />
                          ) : (
                            <span className="search-drop__icon">
                              <Icon name={s.kind === 'competition' ? 'trophy' : 'planet'} size={18} />
                            </span>
                          )}
                          <span className="grow ellipsis">
                            <b>{s.label}</b> {s.verified && <VerifiedBadge size={12} org={s.isOrganization} />}
                            <span className="t-xs t-muted" style={{ display: 'block' }}>{s.sub}</span>
                          </span>
                          <Icon name="chevron-right" size={16} className="t-muted" />
                        </button>
                      </motion.li>
                    ))}
                  </>
                )
                : (
                  <>
                    <li className="search-drop__head">
                      <span>Recent searches</span>
                      <button onMouseDown={() => clear.mutate()}>Clear</button>
                    </li>
                    {recent.data!.map((r) => (
                      <li key={r}>
                        <button onMouseDown={() => { setText(r); setParams({ q: r, type }); }}>
                          <Icon name="search" size={16} />
                          <span className="grow">{r}</span>
                        </button>
                      </li>
                    ))}
                  </>
                )}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {q && (
        <nav className="search-tabs px" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={type === t.id} className={cx(type === t.id && 'is-active')} onClick={() => setParams({ q, type: t.id })}>
              {t.label}
              {type === t.id && <motion.span layoutId="search-tab" className="search-tabs__line" />}
            </button>
          ))}
        </nav>
      )}

      <div className="px">
        {!q && discover.isLoading && (
          <div className="mosaic">
            {[220, 320, 180, 260].map((h, i) => (
              <Skeleton key={i} h={h} r={30} />
            ))}
          </div>
        )}
        {!q && discover.isError && <ErrorState error={discover.error} onRetry={() => void discover.refetch()} />}
        {!q && discover.data && <Mosaic users={discover.data.users} posts={discover.data.posts} />}

        {q && results.isLoading && <Skeleton h={300} />}
        {q && results.isError && <ErrorState error={results.error} onRetry={() => void results.refetch()} />}
        {q && results.data && <Results data={results.data} type={type} q={q} />}
      </div>
    </div>
  );
}

/** Two-column masonry mixing people cards and image posts. */
function Mosaic({ users, posts }: { users: SearchPerson[]; posts: Post[] }) {
  const items: ({ kind: 'user'; u: SearchPerson } | { kind: 'post'; p: Post })[] = [];
  let ui = 0;
  posts.forEach((p, i) => {
    if (i % 3 === 0 && users[ui]) items.push({ kind: 'user', u: users[ui++] });
    items.push({ kind: 'post', p });
  });
  while (users[ui]) items.push({ kind: 'user', u: users[ui++] });
  if (!items.length) return <EmptyState icon="search" title="Nothing to discover yet" />;
  return (
    <div className="mosaic">
      {items.map((it, i) =>
        it.kind === 'user' ? (
          <Reveal key={`u${it.u.id}`} delay={i < 6 ? i * 0.04 : 0}>
            <PersonCard u={it.u} />
          </Reveal>
        ) : (
          <Reveal key={`p${it.p.id}`} delay={i < 6 ? i * 0.04 : 0}>
            <TiltCard className="mosaic__post" max={6}>
              <Link to={`/post/${it.p.id}`} aria-label={`Post by ${it.p.author.displayName}`}>
                <SmartImage src={it.p.imageUrl} alt={it.p.content.slice(0, 80)} style={{ aspectRatio: i % 4 === 1 ? '3 / 5' : i % 4 === 3 ? '1 / 1' : '4 / 5' }} />
                {i % 5 === 2 && (
                  <span className="mosaic__author">
                    <Avatar src={it.p.author.avatarUrl} name={it.p.author.displayName} size={40} ring />
                    <span>
                      <b className="row gap-1">
                        {it.p.author.displayName} {it.p.author.verified && <VerifiedBadge size={14} org={it.p.author.isOrganization} />}
                      </b>
                      <span className="t-xs">@{it.p.author.username}</span>
                    </span>
                  </span>
                )}
              </Link>
            </TiltCard>
          </Reveal>
        ),
      )}
    </div>
  );
}

/** The organiser account shown on a competition result: F1® Events, FIFA® Events or Amerigam Events. */
function organiserAvatar(category: string) {
  if (/formula|motorsport|f1/i.test(category)) return '/assets/images/avatars/f1events.jpg';
  if (/football|soccer/i.test(category)) return '/assets/images/avatars/fifaevents.jpg';
  return '/assets/logos/amerigam-logo.svg';
}

function PersonCard({ u }: { u: SearchPerson }) {
  return (
    <Link to={`/u/${u.username}`} className="person-card">
      <div className="row gap-3">
        <Avatar src={u.avatarUrl} name={u.displayName} size={48} />
        {u.verified && (
          <span className="person-card__badge">
            <VerifiedBadge size={16} org={u.isOrganization} />
          </span>
        )}
        <dl className="person-card__stats">
          <div>
            <dt>
              <Icon name="respect" size={20} stroke={2} />
            </dt>
            <dd>{compact(u.respectCount)}</dd>
          </div>
          <div>
            <dt>
              <Icon name="ranking" size={20} stroke={1.8} />
            </dt>
            <dd>{u.postCount}</dd>
          </div>
        </dl>
      </div>
      <strong className="ellipsis">{u.displayName}</strong>
    </Link>
  );
}

function Results({ data, type, q }: { data: SearchResults; type: string; q: string }) {
  const empty = !data.users.length && !data.posts.length && !data.competitions.length && !data.communities.length;
  if (empty) return <EmptyState icon="search" title={`No results for “${q}”`}>Try another name, post or competition.</EmptyState>;
  const imagePosts = data.posts.filter((p) => p.imageUrl);
  const textPosts = data.posts.filter((p) => !p.imageUrl);
  return (
    <div className="results">
      {(type === 'all' || type === 'person') &&
        data.users.slice(0, type === 'all' ? 2 : 50).map((u, i) => (
          <Reveal key={u.id} delay={i * 0.04}>
            <PersonRow u={u} />
          </Reveal>
        ))}
      {(type === 'all' || type === 'competition') && data.competitions.map((c) => <CompetitionResult key={c.id} c={c} />)}
      {type === 'all' && data.communities.length > 0 && (
        <div className="results__boards no-scrollbar">
          {data.communities.map((b) => (
            <Link key={b.id} to={`/discussion/${b.slug}`} className="chip">
              <Icon name="cards" size={16} /> &nbsp;{b.name}
            </Link>
          ))}
        </div>
      )}
      {(type === 'all' || type === 'post') && imagePosts.length > 0 && <Mosaic users={type === 'all' ? data.users.slice(2) : []} posts={imagePosts} />}
      {(type === 'all' || type === 'post') &&
        textPosts.map((p) => (
          <div key={p.id} className="text-result card">
            <UserName user={p.author} />
            <Link to={`/post/${p.id}`} className="prewrap t-sm" aria-label={`Open post by ${p.author.displayName}`}>
              {p.content}
            </Link>
          </div>
        ))}
    </div>
  );
}

function PersonRow({ u }: { u: SearchPerson }) {
  const { user } = useAuth();
  const toast = useToast();
  const [following, setFollowing] = useState<boolean | null>(null);
  const follow = useMutation({
    mutationFn: () => userApi.follow(u.username),
    onSuccess: (r) => {
      setFollowing(r.following);
      toast.show(r.following ? `Connected with @${u.username}` : 'Disconnected', 'success');
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });
  return (
    <div className="person-row">
      <Avatar src={u.avatarUrl} name={u.displayName} size={58} />
      <UserName user={u} size="lg" className="grow" />
      <Link to={`/u/${u.username}`} className="icon-btn icon-btn--sm" aria-label={`${compact(u.respectCount)} Respect`} title={`${compact(u.respectCount)} Respect`}>
        <Icon name="respect" size={22} />
      </Link>
      {user && user.id !== u.id && (
        <button className={cx('icon-btn icon-btn--sm', following && 't-accent')} onClick={() => follow.mutate()} aria-label="Connect" aria-pressed={!!following}>
          <Icon name={following ? 'star-fill' : 'star'} size={22} />
        </button>
      )}
      <Link to="/ranking" className="icon-btn icon-btn--sm" aria-label="Ranking">
        <Icon name="ranking" size={22} />
      </Link>
    </div>
  );
}

function CompetitionResult({ c }: { c: SearchResults['competitions'][number] }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [saved, setSaved] = useState(!!c.saved);
  const save = useMutation({
    mutationFn: () => competitionApi.save(c.slug),
    onSuccess: (r) => {
      setSaved(r.saved);
      toast.show(r.saved ? 'Saved for later' : 'Removed from saved', 'success');
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });
  return (
    <Reveal>
      <div className="comp-result card">
        <Link to={`/competitions/${c.slug}`} className="comp-result__poster">
          <SmartImage src={c.posterUrl} alt={c.title} />
        </Link>
        <div className="comp-result__body">
          <Link to={`/competitions/${c.slug}`} className="row gap-2">
            <Avatar src={organiserAvatar(c.category)} name={c.category} size={46} />
            <span className="stack" style={{ minWidth: 0 }}>
              <b className="ellipsis">{c.title}</b>
              <span className="t-muted t-sm">{c.category}</span>
            </span>
          </Link>
          <button className={cx('btn btn--sm', saved ? 'btn--surface' : 'btn--accent')} onClick={() => (user ? save.mutate() : navigate('/login'))}>
            {saved ? 'Saved' : 'Save it for later'}
          </button>
          <dl className="comp-result__stats">
            <div>
              <dt>
                <Icon name="respect" size={20} />
              </dt>
              <dd>{compact(c.prizeAP)}</dd>
            </div>
            <div>
              <dt>
                <Icon name="ticket" size={20} />
              </dt>
              <dd>{compact(c.ticketCount)}</dd>
            </div>
            <div>
              <dt>
                <Icon name="user" size={20} />
              </dt>
              <dd>{compact(c.participantCount)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </Reveal>
  );
}
