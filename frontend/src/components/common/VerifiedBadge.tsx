/** Verified tick: blue for people, brand red for events and organizations. */
export function VerifiedBadge({ size = 16, org = false }: { size?: number; org?: boolean }) {
  return (
    <span className={org ? 'verified verified--org' : 'verified'} title={org ? 'Verified organization' : 'Verified'} aria-label={org ? 'Verified organization' : 'Verified account'}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <path
          fill="currentColor"
          d="M12 1.8l2.4 1.9 3-.3 1 2.9 2.7 1.4-.6 3 1.5 2.6-2.2 2.1-.2 3-3 .5-1.7 2.5-2.9-1-2.9 1-1.7-2.5-3-.5-.2-3-2.2-2.1L2.5 10l-.6-3 2.7-1.4 1-2.9 3 .3z"
        />
        <path d="m8 12.2 2.7 2.7L16.3 9.3" fill="none" stroke="var(--c-bg)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
