export type Role = 'USER' | 'ADMIN';

export interface PublicUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  verified: boolean;
  /** event / brand account: red verified badge (people: blue) */
  isOrganization?: boolean;
  role: Role;
}

export interface SessionUser extends PublicUser {
  email: string;
  /** chosen by the person; 'unspecified' = prefer not to say; null = never asked (older accounts) */
  gender: 'female' | 'male' | 'unspecified' | null;
  heroUrl: string | null;
  bio: string;
  credits: number;
  points: number;
  createdAt: string;
}

export interface Headline {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  mediaUrl: string | null;
  linkUrl: string | null;
  position: number;
  active: boolean;
  saved?: boolean;
  createdAt: string;
  author?: { username: string; displayName: string };
}

export interface Post {
  id: string;
  content: string;
  imageUrl: string | null;
  linkUrl: string | null;
  layout: 'FULL' | 'SIDE';
  createdAt: string;
  author: PublicUser;
  community: { id: string; slug: string; name: string } | null;
  counts: { comments: number; respects: number; reposts: number };
  /** count per reaction type, e.g. { love: 3 } */
  reactions?: Record<string, number>;
  viewer: { respected: boolean; saved: boolean; reposted: boolean; reaction?: ReactionType | null };
}

export type ReactionType = 'love' | 'inspiring' | 'educational' | 'fire' | 'applause' | 'funny';

/** One discussion on a post's board; id "general" is the post's own comments. */
export interface PostTopic {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  author: PublicUser;
  commentCount: number;
  memberCount: number;
}

export interface Comment {
  id: string;
  content: string;
  imageUrl: string | null;
  parentId: string | null;
  createdAt: string;
  author: PublicUser;
  counts: { respects: number; replies: number };
  viewer: { respected: boolean };
}

export interface Community {
  id: string;
  slug: string;
  name: string;
  description: string;
  topic: string;
  iconUrl: string | null;
  featured: boolean;
  memberCount: number;
  commentCount?: number;
  membership?: 'OWNER' | 'MEMBER' | null;
  /** boards are invite-only: true when the viewer has a pending invitation */
  invited?: boolean;
  role?: string;
}

export interface UserStats {
  respect: number;
  accuracy: number;
  rank: number;
  tickets: number;
  points: number;
  followers: number;
  following: number;
}

export interface Profile extends PublicUser {
  heroUrl: string | null;
  bio: string;
  about: string;
  isSystem: boolean;
  createdAt: string;
  stats: UserStats;
  isMe: boolean;
  isFollowing: boolean;
}

export interface Memory {
  id: string;
  imageUrl: string;
  caption: string;
  isPrivate: boolean;
  createdAt: string;
}

export interface Achievement {
  id: string;
  key: string;
  name: string;
  description: string;
  rarity: 'RARE' | 'EASY';
  iconUrl: string;
  earned: boolean;
  earnedAt: string | null;
}

export interface Competition {
  id: string;
  slug: string;
  title: string;
  category: string;
  tags: string[];
  posterUrl: string;
  gallery: string[];
  description: string;
  startsAt: string;
  venue: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  prizeAP: number;
  ticketPriceCAP: number;
  participationFeeCAP: number;
  capacity: number;
  saved?: boolean;
  participation?: { id: string; code: string; status: string } | null;
  myTickets?: number;
  seatsLeft?: number;
  participantCount?: number;
}

export interface Ticket {
  id: string;
  code: string;
  holderName: string;
  gate: string;
  seat: string;
  ticketClass: string;
}

/** Outcome of the real confirmation e-mail, as reported by the server (never assumed). */
export interface EmailDelivery {
  sent: boolean;
  reason?: 'not-configured' | 'failed';
  to: string;
}

export interface Booking {
  emailDelivery?: EmailDelivery;
  id: string;
  code: string;
  persons: number;
  contactName: string;
  email: string;
  unitPriceCAP: number;
  totalCAP: number;
  createdAt: string;
  tickets: Ticket[];
  competition: Competition;
}

export interface Participation {
  emailDelivery?: EmailDelivery;
  id: string;
  code: string;
  fullName: string;
  age: number;
  city: string;
  state: string;
  type: 'INDIVIDUAL' | 'TEAM';
  teamName: string | null;
  status: string;
  createdAt: string;
  competition: Competition;
}

export interface PredictionMarket {
  id: string;
  title: string;
  sideA: string;
  sideB: string;
  logoA: string | null;
  logoB: string | null;
  stakeCAP: number;
  closesAt: string;
  result: 'A' | 'B' | null;
  open: boolean;
  totals: { A: number; B: number; poolCAP: number };
  pickers: { A: PublicUser[]; B: PublicUser[] };
  mine: { pick: 'A' | 'B'; stakeCAP: number; payoutCAP: number | null } | null;
  competition: { slug: string; title: string } | null;
}

export type MailAttachment =
  | {
      type: 'tickets';
      bookingId: string;
      code: string;
      competition: { title: string; slug: string; startsAt: string; venue: string };
      tickets: { code: string; holderName: string; gate: string; seat: string; ticketClass: string }[];
      receipt: { item: string; quantity: number; unitPriceCAP: number; totalCAP: number };
    }
  | {
      type: 'participation';
      participationId: string;
      code: string;
      competition: { title: string; slug: string; startsAt: string; venue: string; posterUrl: string };
      participant: { fullName: string; type: string; teamName?: string | null };
      teamSheetUrl?: string;
    }
  | {
      type: 'post';
      postId: string;
      imageUrl: string | null;
      excerpt: string;
      author: { username: string; displayName: string };
    };

export interface MailMessage {
  id: string;
  body: string;
  createdAt: string;
  sender: PublicUser;
  attachments: MailAttachment[];
  quickReplies: string[];
}

export interface MailThreadSummary {
  id: string;
  subject: string;
  lastMessageAt: string;
  starred: boolean;
  unread: boolean;
  counterpart: PublicUser | null;
  preview: MailMessage | null;
}

export interface MailThread {
  id: string;
  subject: string;
  starred: boolean;
  participants: PublicUser[];
  messages: MailMessage[];
}

export interface Notification {
  id: string;
  type: string;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
  actor: PublicUser | null;
}

export interface SearchPerson extends PublicUser {
  respectCount: number;
  points: number;
  postCount: number;
}

export interface SearchResults {
  users: SearchPerson[];
  posts: Post[];
  competitions: (Competition & { participantCount: number; ticketCount: number })[];
  communities: Community[];
}

export interface Suggestion {
  kind: 'person' | 'competition' | 'community';
  label: string;
  sub: string;
  href: string;
  imageUrl?: string | null;
  username?: string;
  verified?: boolean;
  isOrganization?: boolean;
}

export interface RankingRow extends PublicUser {
  rank: number;
  heroUrl: string | null;
  respectCount: number;
  points: number;
}

export interface Paged<T> {
  items: T[];
  nextCursor: string | null;
}

export interface Story {
  id: string;
  imageUrl: string;
  caption: string | null;
  createdAt: string;
  expiresAt: string;
  seen: boolean;
  /** only present on your own stories */
  viewCount?: number;
}
export interface StoryGroup {
  user: PublicUser;
  stories: Story[];
  hasUnseen: boolean;
  latestAt: string;
}
