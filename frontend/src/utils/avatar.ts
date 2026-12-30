/** Mirrors backend/src/services/avatar.service.ts so the edit sheet can preview the default avatar. */
const DIR = '/assets/images/avatars/default';
export const DEFAULTS = {
  female: [`${DIR}/female-1.svg`, `${DIR}/female-2.svg`, `${DIR}/female-3.svg`],
  male: [`${DIR}/male-1.svg`, `${DIR}/male-2.svg`, `${DIR}/male-3.svg`],
} as const;

export const isDefaultAvatar = (url: string | null | undefined) => !url || url.startsWith(`${DIR}/`);

/**
 * Full-figure illustrated hero for the profile stage (mockup "Profile 1"), by the default avatar
 * the person picked themselves (female-* / male-*): gender is never guessed from a name.
 * A person's own uploaded photo or hero always takes priority. null = no figure for that choice yet
 * (the female figure is not in the supplied assets), so the round avatar is shown instead.
 */
const FIGURES: Record<'female' | 'male', string | null> = {
  male: '/assets/images/profile/hero-illustrated.jpg',
  female: null,
};
export function defaultFigureFor(avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl || !avatarUrl.startsWith(`${DIR}/`)) return null;
  const file = avatarUrl.slice(DIR.length + 1);
  if (file.startsWith('female-')) return FIGURES.female;
  if (file.startsWith('male-')) return FIGURES.male;
  return null;
}

export function defaultAvatarFor(gender: string | null | undefined, seed: string): string | null {
  if (gender !== 'female' && gender !== 'male') return null;
  const list = DEFAULTS[gender];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
