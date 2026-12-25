import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/States';

export default function NotFoundPage() {
  return (
    <div className="page" style={{ display: 'grid', placeItems: 'center' }}>
      <EmptyState icon="globe" title="This page doesn’t exist" action={<Link className="btn btn--accent" to="/">Back home</Link>}>
        The link may be broken or the page may have been removed.
      </EmptyState>
    </div>
  );
}
