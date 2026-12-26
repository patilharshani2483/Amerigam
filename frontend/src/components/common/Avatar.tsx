import { useState } from 'react';
import { cx } from '../../utils/format';

interface Props {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
  ring?: boolean;
  /** premium red glow ring: used for your own avatar (sidebar, profile) */
  glow?: boolean;
  /** "online" dot in the brand red (the palette has no green); only shown for the signed-in person */
  online?: boolean;
}

/**
 * Profile picture. Order of priority: uploaded photo → gender default (saved as avatarUrl at sign-up)
 * → the neutral default avatar. Never the person's name or initials.
 */
export function Avatar({ src, name, size = 48, className, ring, glow, online }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const show = src && failed !== src;
  const face = (
    <span
      className={cx('avatar', !show && 'avatar--default', glow && 'avatar--glow', className)}
      style={{ width: size, height: size, boxShadow: ring ? '0 0 0 2px var(--c-primary), 0 0 0 3.5px rgba(255,255,255,.7)' : undefined }}
      title={name}
    >
      {show ? (
        <img src={src} alt="" loading="lazy" draggable={false} onError={() => setFailed(src)} />
      ) : (
        <svg viewBox="0 0 40 40" aria-hidden>
          <circle cx="20" cy="15.5" r="7" />
          <path d="M6.5 36.5c1.8-7 7-10.8 13.5-10.8s11.7 3.8 13.5 10.8" />
        </svg>
      )}
    </span>
  );
  if (!online) return face;
  // dot: 9–18px, centred on the circle's edge at 45° (bottom-right)
  const dot = Math.min(18, Math.max(9, size * 0.24));
  const edge = Math.round(size * 0.146 - dot / 2 + 1);
  return (
    <span className="avatar-wrap" style={{ width: size, height: size }}>
      {face}
      <span className="avatar__status" style={{ width: dot, height: dot, right: edge, bottom: edge }} aria-label="Online" role="img" />
    </span>
  );
}
