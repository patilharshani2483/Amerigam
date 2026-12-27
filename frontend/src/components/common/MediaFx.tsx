import { webpOf } from './SmartImage';
import { useBlurredArt } from '../../utils/blurArt';
import { cx } from '../../utils/format';

/**
 * Decorative layers for a photo frame (the frame must be position: relative): a blurred copy of the
 * photo glowing behind it like cinema backlight, a light that follows the cursor, and a thin animated
 * red/ivory edge that appears on hover. Pure CSS from there on (see "Image FX" in components.css).
 * The backlight uses a pre-blurred tiny copy (utils/blurArt), so scrolling past it costs nothing.
 */
export function MediaFx({ src }: { src: string | null | undefined }) {
  const glow = webpOf(src) ?? src;
  const art = useBlurredArt(glow, 'saturate(1.3)');
  const bg = art.url ?? (art.failed ? glow : null);
  return (
    <>
      {bg && <span className={cx('fx-ambient', art.failed && 'fx-ambient--live')} aria-hidden style={{ backgroundImage: `url("${bg}")` }} />}
      <span className="fx-light" aria-hidden />
      <span className="fx-edge" aria-hidden />
    </>
  );
}
