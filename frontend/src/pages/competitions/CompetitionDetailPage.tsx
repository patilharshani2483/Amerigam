import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { competitionApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Icon } from '../../components/common/Icon';
import { SmartImage } from '../../components/common/SmartImage';
import { Sheet } from '../../components/common/Sheet';
import { ErrorState, Loader } from '../../components/common/States';
import { TiltCard } from '../../components/animations/TiltCard';
import { Reveal } from '../../components/animations/Reveal';
import { clock, cx, dayMonth } from '../../utils/format';
import { LiveLocation } from '../../components/competitions/LiveLocation';

/** Competion In: poster, date/time, tags, prize & price, Book Ticket / Participate, About, Location gallery. */
export default function CompetitionDetailPage() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [gallery, setGallery] = useState<number | null>(null);
  const comp = useQuery({ queryKey: ['competition', slug], queryFn: () => competitionApi.get(slug) });

  const save = useMutation({
    mutationFn: () => competitionApi.save(slug),
    onSuccess: (r) => {
      qc.setQueryData(['competition', slug], { ...comp.data!, saved: r.saved });
      void qc.invalidateQueries({ queryKey: ['competitions'] });
      void qc.invalidateQueries({ queryKey: ['saved'] });
      toast.show(r.saved ? 'Saved for later' : 'Removed from saved', 'success');
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });

  const need = (to: string) => (user ? navigate(to) : navigate('/login', { state: { from: to } }));
  const c = comp.data;

  return (
    <div className="page comp-detail">
      <PageHeader
        title="Competition"
        left={
          <Link to="/competitions" className="icon-btn" aria-label="All competitions">
            <Icon name="trophy" size={30} stroke={1.5} />
          </Link>
        }
        right={
          c && (
            <button className={cx('icon-btn', c.saved && 't-accent')} aria-pressed={!!c.saved} aria-label={c.saved ? 'Remove from saved' : 'Save competition'} disabled={save.isPending} onClick={() => (user ? save.mutate() : navigate('/login'))}>
              <Icon name={c.saved ? 'bookmark-fill' : 'bookmark'} size={28} stroke={1.5} />
            </button>
          )
        }
      />
      {comp.isLoading && <Loader />}
      {comp.isError && <ErrorState error={comp.error} onRetry={() => void comp.refetch()} />}
      {c && (
        <div className="px comp-detail__body">
          <h2 className="comp-detail__title">{c.title}</h2>
          <div className="comp-detail__top">
            <TiltCard className="comp-detail__poster" max={14}>
              <SmartImage src={c.posterUrl} alt={c.title} eager />
            </TiltCard>
            <div className="comp-detail__facts">
              <div className="row gap-2" style={{ flexWrap: 'wrap' }}>
                <span className="chip chip--lg">Date: {dayMonth(c.startsAt)}</span>
                <span className="chip chip--lg">Time: {clock(c.startsAt)}</span>
              </div>
              <div className="comp-detail__tags">
                {c.tags.map((t) => (
                  <span key={t} className="chip chip--muted">
                    {t}
                  </span>
                ))}
              </div>
              <span className="chip chip--lg chip--prize">Win Price: {c.prizeAP} AP</span>
              <span className="comp-detail__price">Price: {c.ticketPriceCAP} CAP</span>
              <button
                type="button"
                className={cx('comp-detail__save', c.saved && 'is-saved')}
                aria-pressed={!!c.saved}
                disabled={save.isPending}
                onClick={() => (user ? save.mutate() : navigate('/login', { state: { from: `/competitions/${c.slug}` } }))}
              >
                <Icon name={c.saved ? 'bookmark-fill' : 'bookmark'} size={18} />
                {c.saved ? 'Saved' : 'Save it for later'}
              </button>
            </div>
          </div>
          <div className="comp-detail__cta">
            <button className="btn btn--surface" onClick={() => need(`/competitions/${c.slug}/book`)} disabled={c.seatsLeft === 0}>
              {c.seatsLeft === 0 ? 'Sold out' : 'Book Ticket'}
            </button>
            {c.participation ? (
              <Link className="btn btn--accent" to={`/participations/${c.participation.id}`}>
                <Icon name="check" size={18} stroke={2.4} /> Participating
              </Link>
            ) : (
              <button className="btn btn--accent" onClick={() => need(`/competitions/${c.slug}/participate`)}>
                Participate
              </button>
            )}
          </div>
          {(c.myTickets ?? 0) > 0 && <p className="t-xs t-muted">You hold {c.myTickets} ticket(s) for this competition · <Link to="/tickets" className="mention">View tickets</Link></p>}

          <Reveal as="section">
            <h3 className="section-title">About Competition</h3>
            <p className={cx('comp-detail__about prewrap', aboutOpen && 'is-open')}>{c.description}</p>
            {c.description.length > 360 && (
              <button className="t-sm t-muted" onClick={() => setAboutOpen((v) => !v)}>
                {aboutOpen ? 'Show less' : 'Read more'}
              </button>
            )}
          </Reveal>

          <Reveal as="section">
            <h3 className="section-title">Location</h3>
            <LiveLocation address={c.address} venue={c.venue} latitude={c.latitude} longitude={c.longitude} />
            {c.gallery.length > 0 && (
              <div className="comp-gallery">
                {c.gallery.slice(0, 5).map((g, i) => (
                  <button key={g} className={cx('comp-gallery__item', i === 0 && 'is-big')} onClick={() => setGallery(i)} aria-label={`Open photo ${i + 1}`}>
                    <SmartImage src={g} alt={`${c.venue} photo ${i + 1}`} />
                  </button>
                ))}
                {c.gallery.length > 1 && (
                  <button className="comp-gallery__more btn btn--accent btn--sm" onClick={() => setGallery(0)}>
                    More
                  </button>
                )}
              </div>
            )}
          </Reveal>
        </div>
      )}
      <Sheet open={gallery !== null} onClose={() => setGallery(null)} variant="center">
        {c && gallery !== null && (
          <div className="lightbox">
            <SmartImage src={c.gallery[gallery]} alt="" eager className="lightbox__img" />
            <div className="row gap-2" style={{ justifyContent: 'center' }}>
              <button className="icon-btn" onClick={() => setGallery((g) => (g! - 1 + c.gallery.length) % c.gallery.length)} aria-label="Previous">
                <Icon name="back" />
              </button>
              <span className="t-sm t-muted">
                {gallery + 1} / {c.gallery.length}
              </span>
              <button className="icon-btn" onClick={() => setGallery((g) => (g! + 1) % c.gallery.length)} aria-label="Next">
                <Icon name="chevron-right" />
              </button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
