/**
 * Default profile avatars, picked from the gender a person chose at sign-up.
 *
 * - Gender is only ever what the person selected themselves; it is never guessed from a name or email.
 * - The avatar is chosen once (deterministically from the user id) and saved in `User.avatarUrl`,
 *   so it is the same on every page and after logging out and back in.
 * - An uploaded photo always wins: defaults are only (re)assigned while the avatar is empty or still a default.
 * - "Prefer not to say" is stored as "unspecified" (neutral avatar, and the person is not asked again);
 *   `null` means the person has never been asked (accounts made before this existed), so the app asks once.
 */
export const GENDERS = ['female', 'male'] as const;
export type Gender = (typeof GENDERS)[number];

const DIR = '/assets/images/avatars/default';
export const DEFAULT_AVATAR_DIR = DIR;
export const DEFAULT_AVATARS: Record<Gender, string[]> = {
  female: [`${DIR}/female-1.svg`, `${DIR}/female-2.svg`, `${DIR}/female-3.svg`],
  male: [`${DIR}/male-1.svg`, `${DIR}/male-2.svg`, `${DIR}/male-3.svg`],
};

/** "female" | "male" stay as they are; anything else (including "unspecified") means not specified. */
export function normaliseGender(value: string | null | undefined): Gender | null {
  return value === 'female' || value === 'male' ? value : null;
}

/** What goes in the database: the choice itself, or null when nothing was chosen. */
export function storedGender(value: string | null | undefined): Gender | 'unspecified' | null {
  return value === 'female' || value === 'male' || value === 'unspecified' ? value : null;
}

/** Stable pick: the same seed always gets the same avatar. */
export function defaultAvatarFor(gender: Gender | null, seed: string): string | null {
  if (!gender) return null;
  const list = DEFAULT_AVATARS[gender];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

export const isDefaultAvatar = (url: string | null | undefined) => !url || url.startsWith(`${DIR}/`);
