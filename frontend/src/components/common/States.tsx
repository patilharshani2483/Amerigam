import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { ApiError } from '../../api/client';

export function Loader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="state" role="status">
      <div className="spinner" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EmptyState({ icon = 'info', title, children, action }: { icon?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="state fade-up">
      <div className="state__icon">
        <Icon name={icon} />
      </div>
      <h3>{title}</h3>
      {children && <p className="t-sm">{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof ApiError ? error.message : 'Something went wrong.';
  const notFound = error instanceof ApiError && error.status === 404;
  return (
    <div className="state fade-up" role="alert">
      <div className="state__icon">
        <Icon name="alert" />
      </div>
      <h3>{notFound ? 'Not found' : 'Couldn’t load this'}</h3>
      <p className="t-sm">{message}</p>
      {onRetry && !notFound && (
        <button className="btn btn--surface btn--sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Skeleton({ h = 120, r, w = '100%' }: { h?: number | string; r?: number | string; w?: number | string }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r }} aria-hidden />;
}
