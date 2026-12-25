import { Link } from 'react-router-dom';
import type { Competition } from '../../types';
import { SmartImage } from '../common/SmartImage';
import { Icon } from '../common/Icon';
import { TiltCard } from '../animations/TiltCard';

/** Competition Home poster tile: tall rounded poster, red ribbon when bookmarked, 3D tilt, quick Preview. */
export function PosterCard({ competition, eager, onPreview }: { competition: Competition; eager?: boolean; onPreview?: (slug: string) => void }) {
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
      {onPreview && (
        <button className="poster__preview glass" aria-label={`Preview ${competition.title}`} title="Preview" onClick={() => onPreview(competition.slug)}>
          <Icon name="eye" size={16} />
        </button>
      )}
    </TiltCard>
  );
}
