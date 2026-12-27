import { Link } from 'react-router-dom';
import type { Competition } from '../../types';
import { SmartImage } from '../common/SmartImage';
import { TiltCard } from '../animations/TiltCard';

/** Competition Home poster tile: tall rounded poster, red ribbon when bookmarked, 3D tilt. */
export function PosterCard({ competition, eager }: { competition: Competition; eager?: boolean }) {
  return (
    <TiltCard className="poster" max={12}>
      <Link to={`/competitions/${competition.slug}`} className="poster__link" aria-label={competition.title}>
        <SmartImage src={competition.posterUrl} alt={competition.title} eager={eager} />
        {competition.saved && <span className="poster__ribbon" aria-label="Saved" />}
        <span className="poster__caption">
          <span className="poster__cat">{competition.category}</span>
          <span className="poster__title">{competition.title}</span>
        </span>
      </Link>
    </TiltCard>
  );
}
