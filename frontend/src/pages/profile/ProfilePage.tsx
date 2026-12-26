import { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { userApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import type { Achievement, Profile } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Icon } from '../../components/common/Icon';
import { SmartImage } from '../../components/common/SmartImage';
import { Sheet } from '../../components/common/Sheet';
import { Divider } from '../../components/common/Divider';
import { EmptyState, ErrorState, Loader, Skeleton } from '../../components/common/States';
import { ProfileCard, RichText } from '../../components/profiles/ProfileCard';
import { PROFILE_TABS, StatsPill, TabRail, type ProfileTab } from '../../components/profiles/ProfileRails';
import { ProfileStage } from '../../components/profiles/ProfileStage';
import { EditProfileSheet } from '../../components/profiles/EditProfileSheet';
import { ComposeSheet } from '../../components/messaging/ComposeSheet';
import { Reveal } from '../../components/animations/Reveal';
import { TiltCard } from '../../components/animations/TiltCard';
import { absoluteUrl, cx } from '../../utils/format';

/**
 * Profile 1 / Profile 9 (stage) → Profile With/Without Photos, Personal Memories,
 * Achievement 1 & 2, Community and About (tabs on the left rail, stats on the right).
 */
export default function ProfilePage() {
  const { username = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (PROFILE_TABS.find((t) => t.id === params.get('tab'))?.id ?? 'photos') as ProfileTab;
  const { user, logout } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const profile = useQuery({ queryKey: ['profile', username], queryFn: () => userApi.profile(username) });
  const follow = useMutation({
    mutationFn: () => userApi.follow(username),
    onSuccess: (r) => {
      qc.setQueryData<Profile>(['profile', username], (p) => p && { ...p, isFollowing: r.following, stats: { ...p.stats, followers: r.followers } });
      toast.show(r.following ? `Connected with @${username}` : `Disconnected from @${username}`, 'success');
    },
    onError: (e) => (e instanceof ApiError && e.status === 401 ? navigate('/login') : toast.show(e instanceof ApiError ? e.message : 'Failed', 'error')),
  });

  const setTab = (t: ProfileTab) => {
    setParams({ tab: t }, { replace: true });
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const share = async () => {
    const url = absoluteUrl(`/u/${username}`);
    if (navigator.share) {
      try {
        await navigator.share({ title: `@${username} on Amerigam`, url });
      } catch {
        /* dismissed */
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast.show('Profile link copied', 'success');
    }
  };

  const p = profile.data;
  return (
    <div className="page profile">
      <header className="profile__head">
        <h1 className="display ellipsis">@{username}</h1>
        <button className="icon-btn" aria-label="Menu" onClick={() => setMenu(true)}>
          <Icon name="menu" size={28} stroke={1.5} />
        </button>
      </header>

      {profile.isLoading && <Loader />}
      {profile.isError && <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />}
      {p && (
        <>
          {!params.get('tab') && <ProfileStage profile={p} onChooseAvatar={() => setEditing(true)} />}
          <div ref={sectionRef} className="profile__section">
            <ProfileCard profile={p} onShare={() => void share()} onMenu={() => setMenu(true)} onFollow={() => (user ? follow.mutate() : navigate('/login'))} onMessage={() => (user ? setMessaging(true) : navigate('/login'))} followPending={follow.isPending} />
            <div className="profile__grid">
              <TabRail active={tab} onChange={setTab} dot="communities" />
              <div className="profile__content">
                <AnimatePresence mode="wait">
                  <motion.div key={tab} initial={{ opacity: 0, x: 18, rotateY: -6 }} animate={{ opacity: 1, x: 0, rotateY: 0 }} exit={{ opacity: 0, x: -18, rotateY: 6 }} transition={{ duration: 0.28 }} style={{ transformPerspective: 1000 }}>
                    {tab === 'photos' && <PhotosTab profile={p} />}
                    {tab === 'memories' && <MemoriesTab profile={p} />}
                    {tab === 'achievements' && <AchievementsTab username={p.username} />}
                    {tab === 'communities' && <CommunitiesTab username={p.username} />}
                    {tab === 'about' && <AboutTab profile={p} />}
                  </motion.div>
                </AnimatePresence>
              </div>
              <StatsPill stats={p.stats} />
            </div>
          </div>

          <Sheet open={menu} onClose={() => setMenu(false)} title={`@${p.username}`}>
            <div className="menu-list">
              {p.isMe && (
                <button onClick={() => { setMenu(false); setEditing(true); }}>
                  <Icon name="edit" size={20} /> Edit profile
                </button>
              )}
              <button onClick={() => { setMenu(false); void share(); }}>
                <Icon name="share" size={20} /> Share profile
              </button>
              {p.isMe && (
                <>
                  <Link to="/mailbox">
                    <Icon name="mail" size={20} /> Mailbox
                  </Link>
                  <Link to="/tickets">
                    <Icon name="ticket" size={20} /> My tickets
                  </Link>
                  <Link to="/saved">
                    <Icon name="bookmark" size={20} /> Saved
                  </Link>
                </>
              )}
              <Link to="/ranking">
                <Icon name="ranking" size={20} /> Ranking
              </Link>
              <Link to="/predict">
                <Icon name="respect" size={20} /> Predict
              </Link>
              {user?.role === 'ADMIN' && (
                <Link to="/admin">
                  <Icon name="shield" size={20} /> Admin
                </Link>
              )}
              {p.isMe && (
                <button
                  className="t-accent"
                  onClick={async () => {
                    await logout();
                    navigate('/login', { replace: true });
                  }}
                >
                  <Icon name="logout" size={20} /> Log out
                </button>
              )}
            </div>
          </Sheet>
          {p.isMe && editing && <EditProfileSheet open={editing} onClose={() => setEditing(false)} profile={p} />}
          {messaging && <ComposeSheet open={messaging} onClose={() => setMessaging(false)} initialTo={p.username} />}
        </>
      )}
    </div>
  );
}

function PhotosTab({ profile }: { profile: Profile }) {
  const q = useQuery({ queryKey: ['profile', profile.username, 'photos'], queryFn: () => userApi.photos(profile.username) });
  if (q.isLoading) return <GallerySkeleton />;
  if (q.isError) return <ErrorState error={q.error} />;
  if (!q.data?.length) {
    // "Profile Without Photos": the faded figure fills the space.
    return (
      <div className="no-photos">
        <SmartImage src={profile.heroUrl ?? '/assets/images/profile/empty-gallery-figure.jpg'} alt="" className="no-photos__figure" />
        <p className="t-sm t-muted">{profile.isMe ? 'Photos you post will appear here.' : 'No photos yet.'}</p>
      </div>
    );
  }
  return (
    <div className="gallery">
      {q.data.map((ph, i) => (
        <Reveal key={ph.id} delay={(i % 6) * 0.05} className={cx('gallery__item', i % 5 === 2 && 'is-wide')}>
          <TiltCard max={8}>
            <Link to={`/post/${ph.id}`}>
              <SmartImage src={ph.imageUrl} alt={ph.content.slice(0, 60)} />
            </Link>
          </TiltCard>
        </Reveal>
      ))}
    </div>
  );
}

function MemoriesTab({ profile }: { profile: Profile }) {
  const toast = useToast();
  const qc = useQueryClient();
  const key = ['profile', profile.username, 'memories'];
  const q = useQuery({ queryKey: key, queryFn: () => userApi.memories(profile.username) });
  const [adding, setAdding] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [priv, setPriv] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: () => userApi.addMemory({ image: file!, caption, isPrivate: priv }),
    onSuccess: () => {
      toast.show('Memory saved', 'success');
      setAdding(false);
      setFile(null);
      setCaption('');
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => userApi.removeMemory(id),
    onSuccess: () => {
      setOpen(null);
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });

  const memories = q.data ?? [];
  const current = memories.find((m) => m.id === open);
  return (
    <>
      {profile.isMe && (
        <button className="btn btn--surface btn--sm" style={{ marginBottom: 12 }} onClick={() => setAdding(true)}>
          <Icon name="plus" size={16} stroke={2.2} /> Add memory
        </button>
      )}
      {q.isLoading && <GallerySkeleton />}
      {q.isError && <ErrorState error={q.error} />}
      {q.isSuccess && memories.length === 0 && <EmptyState icon="book-heart" title="No memories yet">{profile.isMe ? 'Keep your favourite moments here — public or just for you.' : 'Nothing shared here yet.'}</EmptyState>}
      <div className="gallery">
        {memories.map((m, i) => (
          <Reveal key={m.id} delay={(i % 6) * 0.05} className={cx('gallery__item', i % 5 === 2 && 'is-wide')}>
            <TiltCard max={8}>
              <button onClick={() => setOpen(m.id)} aria-label={m.caption || 'Open memory'}>
                <SmartImage src={m.imageUrl} alt={m.caption} />
                {m.isPrivate && (
                  <span className="gallery__lock">
                    <Icon name="lock" size={14} />
                  </span>
                )}
              </button>
            </TiltCard>
          </Reveal>
        ))}
      </div>
      <Sheet open={adding} onClose={() => setAdding(false)} title="New memory">
        <form
          className="stack gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (file) add.mutate();
          }}
        >
          <label className="upload-drop">
            {file ? <img src={URL.createObjectURL(file)} alt="Selected" /> : (
              <>
                <Icon name="image" size={32} />
                <span>Choose a photo</span>
              </>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <input className="input" placeholder="Caption" value={caption} maxLength={300} onChange={(e) => setCaption(e.target.value)} aria-label="Caption" />
          <label className="checkbox">
            <input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} /> Only visible to me
          </label>
          <button className="btn btn--accent btn--block" disabled={!file || add.isPending}>
            {add.isPending ? <span className="spinner spinner--sm" /> : 'Save memory'}
          </button>
        </form>
      </Sheet>
      <Sheet open={!!current} onClose={() => setOpen(null)} variant="center">
        {current && (
          <div className="lightbox">
            <SmartImage src={current.imageUrl} alt={current.caption} className="lightbox__img" eager />
            {current.caption && <p>{current.caption}</p>}
            <p className="t-xs t-muted">{new Date(current.createdAt).toLocaleDateString()}</p>
            {profile.isMe && (
              <button className="btn btn--surface btn--sm t-accent" onClick={() => remove.mutate(current.id)} disabled={remove.isPending}>
                <Icon name="trash" size={16} /> Delete
              </button>
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}

function AchievementsTab({ username }: { username: string }) {
  const q = useQuery({ queryKey: ['profile', username, 'achievements'], queryFn: () => userApi.achievements(username) });
  const [selected, setSelected] = useState<Achievement | null>(null);
  if (q.isLoading) return <Skeleton h={160} />;
  if (q.isError) return <ErrorState error={q.error} />;
  const groups = [
    { label: 'Rare', items: q.data!.filter((a) => a.rarity === 'RARE') },
    { label: 'Easy', items: q.data!.filter((a) => a.rarity === 'EASY') },
  ];
  return (
    <div className="achievements">
      {groups.map((g) => (
        <section key={g.label} className="achievements__group">
          <h3>{g.label}</h3>
          {/* Achievement Page 2: the selected badge expands with its name and description */}
          <AnimatePresence>
            {selected && selected.rarity === g.items[0]?.rarity && (
              <motion.div className="achievement-detail" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <div className="row gap-3">
                  <img src={selected.iconUrl} alt="" className="badge-tile__img" width={40} height={40} />
                  <b>{selected.name}</b>
                </div>
                <Divider variant={5} />
                <p>{selected.description}</p>
                <span className="t-xs t-muted">{selected.earned ? `Earned ${new Date(selected.earnedAt!).toLocaleDateString()}` : 'Not earned yet'}</span>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="badges">
            {g.items
              .filter((a) => a.id !== selected?.id)
              .map((a, i) => (
                <motion.button
                  key={a.id}
                  className={cx('badge-tile', !a.earned && 'is-locked')}
                  onClick={() => setSelected((s) => (s?.id === a.id ? null : a))}
                  title={a.name}
                  aria-label={`${a.name}${a.earned ? '' : ' (locked)'}`}
                  initial={{ opacity: 0, scale: 0.6, rotateY: 90 }}
                  animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                  transition={{ delay: i * 0.06, type: 'spring', stiffness: 260, damping: 18 }}
                  whileHover={{ y: -4, rotateX: 12, rotateY: -12 }}
                  style={{ transformPerspective: 500 }}
                >
                  <img src={a.iconUrl} alt="" className="badge-tile__img" />
                  {!a.earned && (
                    <span className="badge-tile__lock">
                      <Icon name="lock" size={12} />
                    </span>
                  )}
                </motion.button>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function CommunitiesTab({ username }: { username: string }) {
  const q = useQuery({ queryKey: ['profile', username, 'communities'], queryFn: () => userApi.communities(username) });
  if (q.isLoading) return <GallerySkeleton />;
  if (q.isError) return <ErrorState error={q.error} />;
  if (!q.data?.length) return <EmptyState icon="planet" title="No communities yet" action={<Link className="btn btn--accent btn--sm" to="/discussion">Explore boards</Link>} />;
  return (
    <div className="community-tiles">
      {q.data.map((c, i) => (
        <Reveal key={c.id} delay={(i % 6) * 0.05}>
          <TiltCard max={12} className="community-tile">
            <Link to={`/discussion/${c.slug}`} aria-label={c.name} title={`${c.name} · ${c.memberCount} members`}>
              {c.iconUrl ? (
                <SmartImage src={c.iconUrl} alt={c.name} />
              ) : (
                <span className="community-tile__fallback display">{c.name.slice(0, 2)}</span>
              )}
              <span className="community-tile__name">{c.name}</span>
            </Link>
          </TiltCard>
        </Reveal>
      ))}
    </div>
  );
}

function AboutTab({ profile }: { profile: Profile }) {
  return (
    <div className="about">
      {profile.heroUrl && <SmartImage src={profile.heroUrl} alt="" className="about__bg" />}
      <div className="about__text prewrap">{profile.about ? <RichText text={profile.about} /> : <span className="t-muted">{profile.isMe ? 'Add an About section from Edit profile.' : 'No about information yet.'}</span>}</div>
      <dl className="about__facts">
        <div>
          <dt>Joined</dt>
          <dd>{new Date(profile.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</dd>
        </div>
        <div>
          <dt>Connections</dt>
          <dd>{profile.stats.followers}</dd>
        </div>
        <div>
          <dt>AP points</dt>
          <dd>{profile.stats.points}</dd>
        </div>
      </dl>
    </div>
  );
}

function GallerySkeleton() {
  return (
    <div className="gallery">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} h={170} r={22} />
      ))}
    </div>
  );
}
