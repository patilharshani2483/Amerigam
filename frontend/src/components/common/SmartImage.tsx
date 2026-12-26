import { useEffect, useState, type CSSProperties } from 'react';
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
 * The bundled artwork under /assets/images ships with a WebP twin (scripts/make-webp.mjs). Returns that
 * twin's URL, or null for anything else (uploads, remote URLs, SVGs).
 */
export function webpOf(src: string | null | undefined): string | null {
  return src && /^\/assets\/images\/.+\.(jpe?g|png)$/i.test(src) ? src.replace(/\.(jpe?g|png)$/i, '.webp') : null;
}

/**
 * Lazy image with a shimmer placeholder, a soft blur-to-sharp reveal and a graceful fallback (never a
 * broken-image icon). Bundled artwork is served as WebP with the original JPG/PNG as fallback: if the
 * WebP twin is missing, the original loads instead. Images already in the browser cache show instantly,
 * so scrolling never flashes placeholders.
 */
export function SmartImage({ src, alt, className, style, eager, fit = 'cover', position }: Props) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>(src ? 'loading' : 'error');
  const [tryWebp, setTryWebp] = useState(true);
  useEffect(() => {
    setState(src ? 'loading' : 'error');
    setTryWebp(true);
  }, [src]);
  const webp = tryWebp ? webpOf(src) : null;

  const img = src && state !== 'error' && (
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
      onError={() => (webp ? setTryWebp(false) : setState('error'))}
    />
  );

  return (
    <div className={cx('smart-img', className)} style={style} data-loaded={state === 'loaded'}>
      {webp && img ? (
        <picture>
          <source srcSet={webp} type="image/webp" />
          {img}
        </picture>
      ) : (
        img
      )}
      {state === 'error' && (
        <div className="smart-img__fallback">
          <span>{alt}</span>
        </div>
      )}
    </div>
  );
}
