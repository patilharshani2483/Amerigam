import { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import type { Profile } from '../../types';
import { Icon } from '../common/Icon';
import { Avatar } from '../common/Avatar';
import { AnimatedCounter } from '../animations/AnimatedCounter';
import { defaultFigureFor } from '../../utils/avatar';
import { FullBodyAvatar } from './FullBodyAvatar';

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

  return (
    <section ref={ref} className="pstage" onPointerMove={onMove} onPointerLeave={() => { mx.set(0); my.set(0); }}>
      <motion.div className="pstage__blobs" style={{ x: backX, y: backY }} aria-hidden>
        <span className="pstage__blob pstage__blob--top" />
        <span className="pstage__blob pstage__blob--bottom" />
      </motion.div>
      <motion.div className="pstage__figure" style={{ x: figX, y: figY, rotateY: rotY }}>
        {hero ? (
          <FullBodyAvatar src={hero} alt={profile.displayName} />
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

