/** Original "Line 5" / "Line 6" divider assets from the reference set. */
export function Divider({ variant = 5, className = '' }: { variant?: 5 | 6; className?: string }) {
  return <img src={`/assets/dividers/line-${variant}.png`} alt="" aria-hidden className={`divider-img ${className}`} />;
}
