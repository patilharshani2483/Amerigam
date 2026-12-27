import { useEffect, useState } from 'react';

/**
 * Pre-blurred artwork for glow / backlight layers.
 *
 * A CSS `filter: blur(60px)` on a large image is re-rasterised whenever the layer repaints (opacity
 * changes while scrolling, cross-fades, every post in the feed), which is what made scrolling stutter.
 * Instead the image is drawn once into a tiny canvas (blurred, colour-graded) and shown stretched:
 * upscaling a 48px image is already a soft blur, so the layer needs no live filter at all.
 *
 * Results are cached per URL. Images the canvas can't read (another origin without CORS) return null,
 * and the caller keeps the original image with its CSS filter.
 */
const cache = new Map<string, Promise<string | null>>();

function render(src: string, grade: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 48;
        const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
        const w = ratio >= 1 ? size : Math.round(size * ratio);
        const h = ratio >= 1 ? Math.round(size / ratio) : size;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.filter = `blur(2px) ${grade}`.trim();
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        resolve(null); // tainted canvas (cross-origin): fall back to the live filter
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Returns a data URL of the pre-blurred image, null while it is prepared or if it can't be read. */
export function useBlurredArt(src: string | null | undefined, grade = 'saturate(1.4)') {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setUrl(null);
    setFailed(false);
    if (!src) return;
    let alive = true;
    const key = `${grade}|${src}`;
    let job = cache.get(key);
    if (!job) {
      job = render(src, grade);
      cache.set(key, job);
    }
    void job.then((u) => {
      if (!alive) return;
      if (u) setUrl(u);
      else setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [src, grade]);
  return { url, failed };
}
