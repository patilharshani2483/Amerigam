import type { QueryClient } from '@tanstack/react-query';
import type { Socket } from 'socket.io-client';

/** In-app bus for live events that need UI (e.g. the "new posts" pill on Home). */
export const liveBus = new EventTarget();
export type NewPostDetail = { postId: string; authorId: string };

type Counts = Record<string, number>;

/** Returns a copy of `data` where every object with `id === id` has its `counts` merged with `patch`. */
function patchById(data: unknown, id: string, patch: Counts): unknown {
  if (Array.isArray(data)) {
    let changed = false;
    const next = data.map((d) => {
      const n = patchById(d, id, patch);
      if (n !== d) changed = true;
      return n;
    });
    return changed ? next : data;
  }
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (obj.id === id && obj.counts && typeof obj.counts === 'object') {
      return { ...obj, counts: { ...(obj.counts as Counts), ...patch } };
    }
    let changed = false;
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      const n = patchById(v, id, patch);
      if (n !== v) changed = true;
      next[k] = n;
    }
    return changed ? next : data;
  }
  return data;
}

const CONTENT_KEYS = new Set(['feed', 'post', 'profile', 'search', 'saved', 'comments']);

function throttle(fn: () => void, ms: number) {
  let t: ReturnType<typeof setTimeout> | null = null;
  return () => {
    if (t) return;
    t = setTimeout(() => {
      t = null;
      fn();
    }, ms);
  };
}

/** Wires the public real-time events to the TanStack Query cache. */
export function bindLiveEvents(socket: Socket, qc: QueryClient, myId: string) {
  const patch = (id: string, counts: Counts) =>
    qc.setQueriesData({ predicate: (q) => CONTENT_KEYS.has(String(q.queryKey[0])) }, (old: unknown) => (old === undefined ? old : patchById(old, id, counts)));

  // reactions: replace the post's reaction counts wherever it is cached
  const patchReactions = (id: string, reactions: Record<string, number>) => {
    const walk = (data: unknown): unknown => {
      if (Array.isArray(data)) {
        const out = data.map(walk);
        return out.some((v, i) => v !== data[i]) ? out : data;
      }
      if (data && typeof data === 'object') {
        const obj = data as Record<string, unknown>;
        if (obj.id === id && obj.counts && typeof obj.counts === 'object') return { ...obj, reactions };
        let changed = false;
        const next: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(obj)) {
          const n = walk(v);
          if (n !== v) changed = true;
          next[k] = n;
        }
        return changed ? next : data;
      }
      return data;
    };
    qc.setQueriesData({ predicate: (q) => CONTENT_KEYS.has(String(q.queryKey[0])) }, (old: unknown) => (old === undefined ? old : walk(old)));
  };
  socket.on('post:reactions', ({ postId, reactions }: { postId: string; reactions: Record<string, number> }) => patchReactions(postId, reactions));
  socket.on('post:counts', ({ postId, counts }: { postId: string; counts: Counts }) => patch(postId, counts));
  socket.on('comment:counts', ({ commentId, respects }: { commentId: string; respects: number }) => patch(commentId, { respects }));

  socket.on('comment:new', ({ postId, communitySlug, authorId }: { postId?: string; communitySlug?: string; authorId: string }) => {
    if (authorId === myId) return; // our own comment is already in the list
    if (postId) void qc.invalidateQueries({ queryKey: ['comments', 'post', postId] });
    if (communitySlug) void qc.invalidateQueries({ queryKey: ['comments', 'board', communitySlug] });
  });

  socket.on('post:new', (d: NewPostDetail) => {
    if (d.authorId === myId) return;
    liveBus.dispatchEvent(new CustomEvent<NewPostDetail>('post:new', { detail: d }));
  });

  const refreshRanking = throttle(() => {
    void qc.invalidateQueries({ queryKey: ['ranking'] });
    void qc.invalidateQueries({ queryKey: ['profile'], refetchType: 'active' });
  }, 3000);
  socket.on('ranking:changed', refreshRanking);

  const refreshMarkets = throttle(() => void qc.invalidateQueries({ queryKey: ['markets'] }), 1500);
  socket.on('market:changed', refreshMarkets);

  socket.on('competition:changed', ({ slug }: { slug: string }) => {
    void qc.invalidateQueries({ queryKey: ['competition', slug] });
    void qc.invalidateQueries({ queryKey: ['competitions'] });
  });
  // someone shared (or removed) a story: refresh the tray
}

/** "socket" (a long-running server) or "poll" (serverless hosting such as Vercel, where sockets aren't available). */
export const REALTIME_MODE = (import.meta.env.VITE_REALTIME as string | undefined) === 'poll' ? 'poll' : 'socket';

/**
 * Polling stand-in for the socket events: every 15 s (only while the tab is visible) refresh the
 * badges and the data on screen, and announce posts by others that are newer than the feed.
 */
export function startPolling(qc: QueryClient, myId: string, fetchFirstFeedPage: () => Promise<{ items: { id: string; author: { id: string } }[] }>) {
  const announced = new Set<string>();
  const tick = async () => {
    if (document.visibilityState !== 'visible') return;
    void qc.invalidateQueries({ queryKey: ['notifications'] });
    void qc.invalidateQueries({ queryKey: ['mail'] });
    void qc.invalidateQueries({ queryKey: ['session'] });
    for (const key of ['ranking', 'markets', 'competition', 'competitions', 'comments', 'post']) {
      void qc.invalidateQueries({ queryKey: [key], refetchType: 'active' });
    }
    // new posts → the "new posts" pill on Home (same event the socket would send)
    const feed = qc.getQueryData<{ pages: { items: { id: string }[] }[] }>(['feed']);
    if (!feed) return;
    const known = new Set(feed.pages.flatMap((p) => p.items.map((i) => i.id)));
    try {
      const { items } = await fetchFirstFeedPage();
      for (const p of items) {
        if (known.has(p.id) || announced.has(p.id) || p.author.id === myId) continue;
        announced.add(p.id);
        liveBus.dispatchEvent(new CustomEvent<NewPostDetail>('post:new', { detail: { postId: p.id, authorId: p.author.id } }));
      }
    } catch {
      /* offline: try again next tick */
    }
  };
  const id = window.setInterval(() => void tick(), 15_000);
  const onVisible = () => document.visibilityState === 'visible' && void tick();
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    window.clearInterval(id);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
