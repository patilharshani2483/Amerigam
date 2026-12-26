import type { CSSProperties, ReactNode } from 'react';
import { useTilt } from '../../hooks/useTilt';
import { cx } from '../../utils/format';

export function TiltCard({ children, className, max = 9, style, glare = true }: { children: ReactNode; className?: string; max?: number; style?: CSSProperties; glare?: boolean }) {
  const tilt = useTilt<HTMLDivElement>(max);
  return (
    <div ref={tilt.ref} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave} className={cx('tilt', className)} style={style}>
      {children}
      {glare && <span className="tilt__glare" />}
      <span className="fx-edge" aria-hidden />
    </div>
  );
}
