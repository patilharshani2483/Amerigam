import { useState } from 'react';
import { cx } from '../../utils/format';

interface Props {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
  ring?: boolean;
}

/**
 * Profile picture. People who have not uploaded a photo get the default avatar
 * (a neutral silhouette), never their name or initials.
 */
export function Avatar({ src, name, size = 48, className, ring }: Props) {
  const [failed, setFailed] = useState(false);
  const show = src && !failed;
  return (
    <span
      className={cx('avatar', !show && 'avatar--default', className)}
      style={{ width: size, height: size, boxShadow: ring ? '0 0 0 2px var(--c-primary), 0 0 0 3.5px rgba(255,255,255,.7)' : undefined }}
      title={name}
    >
      {show ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <svg viewBox="0 0 40 40" aria-hidden>
          <circle cx="20" cy="15.5" r="7" />
          <path d="M6.5 36.5c1.8-7 7-10.8 13.5-10.8s11.7 3.8 13.5 10.8" />
        </svg>
      )}
    </span>
  );
}
