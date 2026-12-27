/** Mirrors backend/src/services/avatar.service.ts so the edit sheet can preview the default avatar. */
const DIR = '/assets/images/avatars/default';
export const DEFAULTS = {
  female: [`${DIR}/female-1.svg`, `${DIR}/female-2.svg`, `${DIR}/female-3.svg`],
  male: [`${DIR}/male-1.svg`, `${DIR}/male-2.svg`, `${DIR}/male-3.svg`],
} as const;

export const isDefaultAvatar = (url: string | null | undefined) => !url || url.startsWith(`${DIR}/`);

export function defaultAvatarFor(gender: string | null | undefined, seed: string): string | null {
  if (gender !== 'female' && gender !== 'male') return null;
  const list = DEFAULTS[gender];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
