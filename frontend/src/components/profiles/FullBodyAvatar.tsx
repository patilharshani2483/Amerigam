import { useState } from 'react';

/**
 * The profile centrepiece: a full-body illustrated character, head to shoes (mockup "Profile 1").
 * It rises in on arrival and breathes very gently while idle.
 * An ordinary uploaded photo (not a cut-out figure) is shown as a centred rounded card instead,
 * so it is never squeezed or cropped into the figure shape.
 */
export function FullBodyAvatar({ src, alt }: { src: string; alt: string }) {
  const [photo, setPhoto] = useState(false);
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      decoding="async"
      className={photo ? 'fullbody is-photo' : 'fullbody'}
      onLoad={(e) => setPhoto(!hasTransparentCorners(e.currentTarget))}
    />
  );
}

/** True for a cut-out figure: corners see-through, or painted in the page background (#151718). */
function hasTransparentCorners(img: HTMLImageElement): boolean {
  const src = img.currentSrc || img.src;
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return true;
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 8;
    const ctx = c.getContext('2d');
    if (!ctx) return true;
    ctx.drawImage(img, 0, 0, 8, 8);
    const d = ctx.getImageData(0, 0, 8, 8).data;
    const bg = [0x15, 0x17, 0x18];
    const corner = (x: number, y: number) => {
      const i = (y * 8 + x) * 4;
      return d[i + 3] < 200 || bg.every((v, k) => Math.abs(d[i + k] - v) <= 12);
    };
    return [corner(0, 0), corner(7, 0), corner(0, 7), corner(7, 7)].every(Boolean);
  } catch {
    // cross-origin image we cannot read: only PNG/WebP can carry a cut-out
    return /\.(png|webp)(\?|$)/i.test(src);
  }
}
