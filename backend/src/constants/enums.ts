export const ROLES = ['USER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const POST_LAYOUTS = ['FULL', 'SIDE'] as const;
export const PARTICIPATION_TYPES = ['INDIVIDUAL', 'TEAM'] as const;
export const PREDICTION_SIDES = ['A', 'B'] as const;
export const RARITIES = ['RARE', 'EASY'] as const;

export const COMMUNITY_TOPICS = [
  'Dance',
  'Music',
  'Motorsport',
  'Football',
  'Basketball',
  'Cricket',
  'Esports',
  'Art & Design',
  'Lifestyle',
  'Other',
] as const;

export const COMPETITION_CATEGORIES = ['Football', 'Formula 1', 'Esports', 'Basketball', 'Cricket'] as const;

export const NOTIFICATION_TYPES = {
  RESPECT: 'RESPECT',
  COMMENT: 'COMMENT',
  REPLY: 'REPLY',
  FOLLOW: 'FOLLOW',
  MAIL: 'MAIL',
  INVITE: 'INVITE',
  ACHIEVEMENT: 'ACHIEVEMENT',
  BOOKING: 'BOOKING',
  PARTICIPATION: 'PARTICIPATION',
  PREDICTION: 'PREDICTION',
  MENTION: 'MENTION',
} as const;

export const SYSTEM_MAILER_USERNAME = 'amerigam.events';
