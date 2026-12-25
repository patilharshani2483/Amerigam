import { Link } from 'react-router-dom';

export function LogoMark({ size = 42 }: { size?: number }) {
  return <img src="/assets/logos/amerigam-logo.svg" width={size} height={size} alt="Amerigam" className="logo-mark" />;
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`wordmark display ${className}`} aria-label="Amerigam home">
      amerigam
    </Link>
  );
}
