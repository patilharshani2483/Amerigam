import { useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import type { Profile } from '../../types';
import { Icon } from '../common/Icon';
import { Avatar } from '../common/Avatar';
import { AnimatedCounter } from '../animations/AnimatedCounter';
import { defaultFigureFor } from '../../utils/avatar';

/**
 * "Profile 1" / "Profile 9": the full-figure hero standing in front of two soft blob
 * panels with the four stats. Layers move at different depths with the pointer.
 */
export function ProfileStage({ profile, onChooseAvatar }: { profile: Profile; onChooseAvatar?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 18 });
  const sy = useSpring(my, { stiffness: 120, damping: 18 });
  const backX = useTransform(sx, (v) => v * -10);
  const backY = useTransform(sy, (v) => v * -8);
  const figX = useTransform(sx, (v) => v * 14);
  const figY = useTransform(sy, (v) => v * 6);
  const rotY = useTransform(sx, (v) => v * 6);

  const onMove = (e: React.PointerEvent) => {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const s = profile.stats;
  // own hero photo first; otherwise the illustrated figure for the default avatar they chose
  const hero = profile.heroUrl ?? defaultFigureFor(profile.avatarUrl);
  // A cut-out figure (transparent PNG) stands free on the stage; an ordinary photo is
  // shown as a centred rounded card instead of being squeezed into the figure mask.
  const [photo, setPhoto] = useState(false);
  const onHeroLoad = (e: React.SyntheticEvent<HTMLImageElement>) => setPhoto(!hasTransparentCorners(e.currentTarget));

  return (
    <section ref={ref} className="pstage" onPointerMove={onMove} onPointerLeave={() => { mx.set(0); my.set(0); }}>
      <motion.div className="pstage__blobs" style={{ x: backX, y: backY }} aria-hidden>
        <span className="pstage__blob pstage__blob--top" />
        <span className="pstage__blob pstage__blob--bottom" />
      </motion.div>
      <motion.div className="pstage__figure" style={{ x: figX, y: figY, rotateY: rotY }}>
        {hero ? (
          <img src={hero} alt={profile.displayName} draggable={false} className={photo ? 'is-photo' : undefined} onLoad={onHeroLoad} />
        ) : (
          <div className="pstage__avatar">
            <Avatar src={profile.avatarUrl} name={profile.displayName} size={190} glow online={profile.isMe} />
            {/* own profile without a photo or avatar yet: invite the person to pick one (never guessed) */}
            {profile.isMe && !profile.avatarUrl && onChooseAvatar && (
              <button type="button" className="btn btn--accent btn--sm pstage__choose" onClick={onChooseAvatar}>
                Choose your avatar
              </button>
            )}
          </div>
        )}
      </motion.div>
      <div className="pstage__stat pstage__stat--tl" title="Respect received">
        <Icon name="respect" size={36} stroke={1.8} />
        <AnimatedCounter value={s.respect} format="compact" />
      </div>
      <div className="pstage__stat pstage__stat--tr" title="Prediction accuracy">
        <Icon name="star" size={36} stroke={1.6} />
        <AnimatedCounter value={s.accuracy} suffix="%" />
      </div>
      <Link to="/ranking" className="pstage__stat pstage__stat--bl" title="Rank">
        <Icon name="ranking" size={34} stroke={1.6} />
        <AnimatedCounter value={s.rank} />
      </Link>
      <div className="pstage__stat pstage__stat--br" title="Tickets & participations">
        <Icon name="ticket" size={38} stroke={1.5} />
        <AnimatedCounter value={s.tickets} />
      </div>
    </section>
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
