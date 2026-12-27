import { api, http, toFormData } from './client';
import type {
  PostTopic,
  ReactionType,
  Achievement,
  Booking,
  Comment,
  Community,
  Competition,
  Headline,
  MailThread,
  MailThreadSummary,
  MailMessage,
  Memory,
  Notification,
  Paged,
  Participation,
  Post,
  PredictionMarket,
  Profile,
  PublicUser,
  RankingRow,
  SearchPerson,
  SearchResults,
  SessionUser,
  Suggestion,
} from '../types';

async function paged<T>(path: string, query: Record<string, unknown>): Promise<Paged<T>> {
  const { data, meta } = await http.get<T[]>(path, query);
  return { items: data, nextCursor: (meta?.nextCursor as string | null) ?? null };
}

export const authApi = {
  config: () => api.get<{ googleEnabled: boolean }>('/auth/config'),
  me: () => api.get<{ user: SessionUser | null }>('/auth/me'),
  checkEmail: (email: string) => api.post<{ exists: boolean; hasPassword: boolean; google: boolean }>('/auth/check-email', { email }),
  login: (email: string, password: string) => api.post<{ user: SessionUser }>('/auth/login', { email, password }),
  register: (body: { email: string; password: string; displayName: string; username: string; gender: 'female' | 'male' | 'unspecified'; acceptTerms: true }) =>
    api.post<{ user: SessionUser }>('/auth/register', body),
  google: (credential: string) => api.post<{ user: SessionUser }>('/auth/google', { credential }),
  logout: () => api.post('/auth/logout'),
};

export const headlineApi = {
  list: () => api.get<Headline[]>('/headlines'),
  toggleSave: (id: string) => api.post<{ saved: boolean }>(`/headlines/${id}/save`),
};

export const postApi = {
  feed: (cursor?: string) => paged<Post>('/feed', { cursor, limit: 10 }),
  get: (id: string) => api.get<Post>(`/posts/${id}`),
  create: (v: { content: string; layout: 'FULL' | 'SIDE'; image?: File | null; communityId?: string; linkUrl?: string }) =>
    api.post<Post>('/posts', toFormData({ content: v.content, layout: v.layout, image: v.image ?? undefined, communityId: v.communityId, linkUrl: v.linkUrl })),
  remove: (id: string) => api.del(`/posts/${id}`),
  respect: (id: string) => api.post<{ respected: boolean; count: number }>(`/posts/${id}/respect`),
  respects: (id: string) => api.get<{ count: number; users: (PublicUser & { givenAt: string })[] }>(`/posts/${id}/respects`),
  react: (id: string, type: ReactionType | null) =>
    api.post<{ reaction: ReactionType | null; reactions: Record<string, number> }>(`/posts/${id}/react`, { type }),
  repost: (id: string) => api.post<{ reposted: boolean; count: number }>(`/posts/${id}/repost`),
  save: (id: string) => api.post<{ saved: boolean; count: number }>(`/posts/${id}/save`),
  share: (id: string, to: string, note = '') => api.post<{ conversationId: string }>(`/posts/${id}/share`, { to, note }),
  comments: (id: string, cursor?: string, topic?: string) => paged<Comment>(`/posts/${id}/comments`, { cursor, limit: 50, topic }),
  comment: (id: string, v: { content: string; parentId?: string; image?: File | null; topicId?: string }) =>
    api.post<Comment>(
      `/posts/${id}/comments`,
      toFormData({ content: v.content, parentId: v.parentId, image: v.image ?? undefined, topicId: v.topicId }),
    ),
  /** the post's discussion board: General first, then the discussions people started */
  topics: (id: string) => api.get<PostTopic[]>(`/posts/${id}/topics`),
  topic: (id: string, topicId: string) => api.get<PostTopic>(`/posts/${id}/topics/${topicId}`),
  createTopic: (id: string, v: { title: string; description: string }) => api.post<PostTopic>(`/posts/${id}/topics`, v),
};

export const commentApi = {
  respect: (id: string) => api.post<{ respected: boolean; count: number }>(`/comments/${id}/respect`),
  remove: (id: string) => api.del(`/comments/${id}`),
};

export const communityApi = {
  topics: () => api.get<string[]>('/communities/topics'),
  list: (q?: string) => api.get<Community[]>('/communities', { q }),
  get: (slug: string) => api.get<Community>(`/communities/${slug}`),
  create: (v: { name: string; topic: string; description?: string; invite: string[] }) => api.post<Community>('/communities', v),
  join: (slug: string) => api.post<{ membership: string; memberCount: number }>(`/communities/${slug}/join`),
  leave: (slug: string) => api.del<{ membership: null; memberCount: number }>(`/communities/${slug}/join`),
  invite: (slug: string, usernames: string[]) => api.post<{ invited: number }>(`/communities/${slug}/invites`, { invite: usernames }),
  comments: (slug: string, cursor?: string) => paged<Comment>(`/communities/${slug}/comments`, { cursor, limit: 50 }),
  comment: (slug: string, v: { content: string; parentId?: string; image?: File | null }) =>
    api.post<Comment>(`/communities/${slug}/comments`, toFormData({ content: v.content, parentId: v.parentId, image: v.image ?? undefined })),
};

export const userApi = {
  profile: (u: string) => api.get<Profile>(`/users/${u}`),
  update: (v: { displayName?: string; bio?: string; about?: string; gender?: 'female' | 'male' | 'unspecified'; resetAvatar?: boolean; defaultAvatar?: string; avatar?: File | null; hero?: File | null }) =>
    api.patch<{ user: SessionUser }>('/users/me', toFormData({ ...v, avatar: v.avatar ?? undefined, hero: v.hero ?? undefined })),
  follow: (u: string) => api.post<{ following: boolean; followers: number }>(`/users/${u}/follow`),
  posts: (u: string, cursor?: string) => paged<Post>(`/users/${u}/posts`, { cursor }),
  photos: (u: string) => api.get<{ id: string; imageUrl: string; content: string }[]>(`/users/${u}/photos`),
  memories: (u: string) => api.get<Memory[]>(`/users/${u}/memories`),
  addMemory: (v: { image: File; caption: string; isPrivate: boolean }) => api.post<Memory>('/memories', toFormData(v)),
  removeMemory: (id: string) => api.del(`/memories/${id}`),
  achievements: (u: string) => api.get<Achievement[]>(`/users/${u}/achievements`),
  communities: (u: string) => api.get<Community[]>(`/users/${u}/communities`),
  contacts: (q = '') => api.get<PublicUser[]>('/users/contacts', { q }),
  saved: () => api.get<{ posts: Post[]; competitions: Competition[]; headlines: Headline[] }>('/users/me/saved'),
  ranking: () => api.get<{ items: RankingRow[]; me: { rank: number; user: PublicUser; respectCount: number; points: number } | null }>('/ranking', { limit: 60 }),
  wallet: () => api.get<{ credits: number; points: number }>('/me/wallet'),
  notifications: () => api.get<{ items: Notification[]; unread: number }>('/me/notifications'),
  readNotifications: () => api.post('/me/notifications/read'),
};

export const searchApi = {
  search: (q: string, type: string) => api.get<SearchResults>('/search', { q, type }),
  discover: () => api.get<{ users: SearchPerson[]; posts: Post[] }>('/search/discover'),
  suggestions: (q: string) => api.get<Suggestion[]>('/search/suggestions', { q }),
  recent: () => api.get<string[]>('/search/recent'),
  clearRecent: () => api.del('/search/recent'),
};

export const competitionApi = {
  categories: () => api.get<string[]>('/competitions/categories'),
  list: (q: { category?: string; saved?: boolean } = {}) => api.get<Competition[]>('/competitions', { category: q.category, saved: q.saved ? 'true' : undefined }),
  get: (slug: string) => api.get<Competition>(`/competitions/${slug}`),
  save: (slug: string) => api.post<{ saved: boolean }>(`/competitions/${slug}/save`),
  book: (slug: string, v: { persons: number; contactName: string; email: string; phone: string; holders: string[] }) =>
    api.post<Booking>(`/competitions/${slug}/bookings`, v),
  participate: (slug: string, v: Record<string, unknown>) => api.post<Participation>(`/competitions/${slug}/participations`, v),
  booking: (id: string) => api.get<Booking>(`/bookings/${id}`),
  participation: (id: string) => api.get<Participation>(`/participations/${id}`),
  markets: () => api.get<PredictionMarket[]>('/predictions'),
  predict: (id: string, pick: 'A' | 'B', stakeCAP: number) => api.post<{ credits: number }>(`/predictions/${id}`, { pick, stakeCAP }),
};

export const mailApi = {
  list: (filter: 'all' | 'starred' | 'unread' = 'all') => api.get<MailThreadSummary[]>('/mailbox', { filter }),
  unread: () => api.get<{ unread: number }>('/mailbox/unread-count'),
  get: (id: string) => api.get<MailThread>(`/mailbox/${id}`),
  compose: (v: { to: string[]; subject: string; body: string }) => api.post<{ id: string }>('/mailbox', v),
  reply: (id: string, body: string) => api.post<MailMessage>(`/mailbox/${id}/messages`, { body }),
  forward: (id: string, to: string[], note = '') => api.post<{ id: string }>(`/mailbox/${id}/forward`, { to, note }),
  star: (id: string, starred: boolean) => api.patch<{ starred: boolean }>(`/mailbox/${id}`, { starred }),
  markUnread: (id: string) => api.patch(`/mailbox/${id}`, { read: false }),
  remove: (id: string) => api.del(`/mailbox/${id}`),
};

export const adminApi = {
  stats: () => api.get<Record<string, number>>('/admin/stats'),
  headlines: () => api.get<{ items: Headline[]; maxActive: number }>('/admin/headlines'),
  createHeadline: (v: Record<string, unknown>) => api.post<Headline>('/admin/headlines', toFormData(v)),
  updateHeadline: (id: string, v: Record<string, unknown>) => api.patch<Headline>(`/admin/headlines/${id}`, toFormData(v)),
  deleteHeadline: (id: string) => api.del(`/admin/headlines/${id}`),
  users: (q = '') => api.get<(SessionUser & { respectCount: number })[]>('/admin/users', { q }),
  updateUser: (id: string, v: { role?: string; verified?: boolean; creditsDelta?: number }) => api.patch(`/admin/users/${id}`, v),
  createMarket: (v: Record<string, unknown>) => api.post('/admin/predictions', v),
  resolveMarket: (id: string, result: 'A' | 'B') => api.post(`/admin/predictions/${id}/resolve`, { result }),
};

