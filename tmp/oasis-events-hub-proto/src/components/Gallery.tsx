import { GALLERY } from '../data/events';
import { mediaById } from '../data/media';

// Synthetic gallery: artificial pictures plus video PLACEHOLDERS. There is no video file and no
// playback; a placeholder is a still picture with a clearly labelled badge.
export function Gallery({ eventId }: { eventId: string }) {
  const items = GALLERY.filter((g) => g.eventId === eventId);
  return (
    <section className="card" aria-label="Event gallery" data-testid="event-gallery">
      <h2 className="section-title">Gallery ({items.length})</h2>
      {items.length === 0 && <p className="empty">No gallery items for this event yet.</p>}
      <ul className="gallery">
        {items.map((g) => {
          const m = mediaById(g.mediaId);
          if (!m) return null;
          return (
            <li key={g.id} className="gitem" data-testid={`gallery-${g.id}`} data-kind={g.kind}>
              <div className="gmedia">
                <img src={m.src} alt={g.kind === 'video' ? `Video placeholder: ${g.caption}` : `${m.alt}. ${g.caption}`} />
                {g.kind === 'video' && (
                  <span className="vbadge" data-testid={`video-placeholder-${g.id}`}>
                    <span aria-hidden="true">▶ </span>Video placeholder
                  </span>
                )}
              </div>
              <p className="gcap">{g.caption}</p>
              {g.kind === 'video' && <p className="gnote">No video file: demonstration only.</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
