import { useState, type CSSProperties } from 'react';
import { cx } from '../../utils/format';

interface Props {
  src: string | null | undefined;
  alt: string;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
  fit?: 'cover' | 'contain';
  position?: string;
}

/**
 * Lazy image with a short fade-in and a graceful fallback (never a broken-image icon).
 * Images already in the browser cache show instantly, so scrolling never flashes placeholders.
 */
export function SmartImage({ src, alt, className, style, eager, fit = 'cover', position }: Props) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>(src ? 'loading' : 'error');
  return (
    <div className={cx('smart-img', className)} style={style} data-loaded={state === 'loaded'}>
      {src && state !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          ref={(el) => {
            if (el && el.complete && el.naturalWidth > 0 && state === 'loading') setState('loaded');
          }}
          style={{ objectFit: fit, objectPosition: position }}
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
        />
      )}
      {state === 'error' && <div className="smart-img__fallback">{alt}</div>}
    </div>
  );
}
