import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

/** CODE128 barcode of the ticket code. */
export function Barcode({ value, height = 64, color = '#151718', className = '' }: { value: string; height?: number; color?: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    try {
      JsBarcode(ref.current, value, { format: 'CODE128', displayValue: false, margin: 0, height, width: 2, lineColor: color, background: 'transparent' });
      ref.current.setAttribute('preserveAspectRatio', 'none');
      ref.current.style.width = '100%';
    } catch {
      /* invalid value: leave empty */
    }
  }, [value, height, color]);
  return <svg ref={ref} className={`barcode ${className}`} role="img" aria-label={`Barcode ${value}`} />;
}
