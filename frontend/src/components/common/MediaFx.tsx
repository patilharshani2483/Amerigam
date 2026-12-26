import { webpOf } from './SmartImage';

/**
 * Decorative layers for a photo frame (the frame must be position: relative): a blurred copy of the
 * photo glowing behind it like cinema backlight, a light that follows the cursor, and a thin animated
 * red/ivory edge that appears on hover. Pure CSS from there on (see "Image FX" in components.css).
 */
export function MediaFx({ src }: { src: string | null | undefined }) {
  const glow = webpOf(src) ?? src;
  return (
    <>
      {glow && <span className="fx-ambient" aria-hidden style={{ backgroundImage: `url("${glow}")` }} />}
      <span className="fx-light" aria-hidden />
      <span className="fx-edge" aria-hidden />
    </>
  );
}
