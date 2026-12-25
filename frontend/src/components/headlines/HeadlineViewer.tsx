import type { Headline } from '../../types';
import { Sheet } from '../common/Sheet';
import { SmartImage } from '../common/SmartImage';
import { Icon } from '../common/Icon';

/** "Watch Now": plays the headline's video if one is attached, otherwise shows the story. */
export function HeadlineViewer({ headline, onClose, onToggleSave }: { headline: Headline | null; onClose: () => void; onToggleSave: (h: Headline) => void }) {
  return (
    <Sheet open={!!headline} onClose={onClose} variant="center">
      {headline && (
        <div className="viewer">
          {headline.mediaUrl ? (
            <video className="viewer__media" src={headline.mediaUrl} poster={headline.imageUrl} controls autoPlay playsInline preload="metadata" />
          ) : (
            <SmartImage src={headline.imageUrl} alt={headline.title} className="viewer__media" fit="contain" eager />
          )}
          <div className="viewer__body">
            <span className="chip">Headline</span>
            <h2 className="display">{headline.title}</h2>
            {headline.subtitle && <p className="t-muted">{headline.subtitle}</p>}
            <div className="row gap-2" style={{ marginTop: 8 }}>
              {headline.linkUrl && (
                <a className="btn btn--accent" href={headline.linkUrl} target="_blank" rel="noopener noreferrer">
                  Read the story <Icon name="chevron-right" size={18} />
                </a>
              )}
              <button className="btn btn--surface" onClick={() => onToggleSave(headline)} aria-pressed={!!headline.saved}>
                <Icon name={headline.saved ? 'bookmark-fill' : 'bookmark'} size={18} /> {headline.saved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Sheet>
  );
}
