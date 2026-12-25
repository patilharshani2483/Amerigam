import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { competitionApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Sheet } from '../common/Sheet';
import { Icon } from '../common/Icon';
import { SmartImage } from '../common/SmartImage';
import { ErrorState, Loader } from '../common/States';
import { TiltCard } from '../animations/TiltCard';
import { clock, cx, dayMonth } from '../../utils/format';

function useCountdown(iso?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'Started';
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s}s`;
}

/**
 * Quick preview of a competition from Competition Home: poster, key facts, live seats,
 * countdown, and the next steps (Save · Details · Participate · Book). Data comes from the
 * same detail endpoint as the full page; seats refresh live when others book.
 */
export function CompetitionPreviewSheet({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const comp = useQuery({ queryKey: ['competition', slug], queryFn: () => competitionApi.get(slug!), enabled: !!slug });
  const c = comp.data;
  const countdown = useCountdown(c?.startsAt);

  const save = useMutation({
    mutationFn: () => competitionApi.save(slug!),
    onSuccess: (r) => {
      qc.setQueryData(['competition', slug], { ...c!, saved: r.saved });
      void qc.invalidateQueries({ queryKey: ['competitions'] });
      void qc.invalidateQueries({ queryKey: ['saved'] });
      toast.show(r.saved ? 'Saved for later' : 'Removed from saved', 'success');
    },
    onError: (e) => toast.show(e instanceof ApiError ? e.message : 'Failed', 'error'),
  });

  const go = (to: string) => {
    onClose();
    navigate(user ? to : '/login', user ? undefined : { state: { from: to } });
  };

  return (
    <Sheet open={!!slug} onClose={onClose} title="Preview">
      {comp.isLoading && <Loader />}
      {comp.isError && <ErrorState error={comp.error} onRetry={() => void comp.refetch()} />}
      {c && (
        <div className="cpreview">
          <div className="cpreview__top">
            <TiltCard className="cpreview__poster" max={14}>
              <SmartImage src={c.posterUrl} alt={c.title} eager />
              {c.saved && <span className="poster__ribbon" aria-label="Saved" />}
            </TiltCard>
            <div className="cpreview__facts">
              <span className="poster__cat">{c.category}</span>
              <h3 className="cpreview__title">{c.title}</h3>
              <span className="t-sm">
                <Icon name="calendar" size={15} /> {dayMonth(c.startsAt)} · {clock(c.startsAt)}
              </span>
              <span className="t-sm t-muted ellipsis">
                <Icon name="location" size={15} /> {c.venue}
              </span>
              <div className="cpreview__stats">
                <span>
                  <b>{c.prizeAP}</b> AP prize
                </span>
                <span>
                  <b>{c.ticketPriceCAP}</b> CAP ticket
                </span>
                <motion.span key={c.seatsLeft} initial={{ scale: 1.15, color: '#C9313B' }} animate={{ scale: 1, color: '#FFFFFF' }}>
                  <b>{c.seatsLeft ?? c.capacity}</b> seats left
                </motion.span>
              </div>
              {countdown && (
                <span className="cpreview__countdown" aria-live="off">
                  Starts in <b>{countdown}</b>
                </span>
              )}
            </div>
          </div>

          {c.gallery.length > 0 && (
            <div className="cpreview__gallery">
              {c.gallery.slice(0, 4).map((g, i) => (
                <motion.div key={g} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
                  <SmartImage src={g} alt="" />
                </motion.div>
              ))}
            </div>
          )}

          <p className="cpreview__about">{c.description}</p>

          {c.participation && (
            <Link to={`/participations/${c.participation.id}`} className="pass-status" onClick={onClose}>
              <Icon name="check-circle" size={16} /> You’re participating · {c.participation.status.toLowerCase()}
            </Link>
          )}

          <div className="cpreview__actions">
            <button
              className={cx('btn btn--ghost', c.saved && 't-accent')}
              aria-pressed={!!c.saved}
              disabled={save.isPending}
              onClick={() => (user ? save.mutate() : go(`/competitions/${c.slug}`))}
            >
              <Icon name={c.saved ? 'bookmark-fill' : 'bookmark'} size={18} /> {c.saved ? 'Saved' : 'Save'}
            </button>
            <Link className="btn btn--surface" to={`/competitions/${c.slug}`} onClick={onClose}>
              Details
            </Link>
            {c.participation ? (
              <Link className="btn btn--surface" to={`/participations/${c.participation.id}`} onClick={onClose}>
                My pass
              </Link>
            ) : (
              <button className="btn btn--surface" onClick={() => go(`/competitions/${c.slug}/participate`)}>
                Participate
              </button>
            )}
            <button className="btn btn--accent" disabled={c.seatsLeft === 0} onClick={() => go(`/competitions/${c.slug}/book`)}>
              {c.seatsLeft === 0 ? 'Sold out' : 'Book Ticket'}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
