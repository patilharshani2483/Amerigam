import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { competitionApi } from '../../api/endpoints';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, Loader } from '../../components/common/States';
import { TicketVertical, ticketDetails } from '../../components/competitions/TicketVertical';
import { TicketStrip } from '../../components/competitions/TicketStrip';
import { TiltCard } from '../../components/animations/TiltCard';
import { clock } from '../../utils/format';

/** Preview 1 (Ticket Preview, the primary ticket) → Preview 2 (all tickets) → mailbox confirmation. */
export default function BookingPreviewPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const booking = useQuery({ queryKey: ['booking', id], queryFn: () => competitionApi.booking(id) });
  const b = booking.data;
  const reduce = useReducedMotion();
  const ticketRef = useRef<HTMLDivElement>(null);

  // GSAP "print" timeline for the freshly issued ticket: the red body feeds out, the QR stamps in,
  // the text types in line by line and the stub tears into place.
  useLayoutEffect(() => {
    if (step !== 1 || !b || reduce || !ticketRef.current) return;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from('.tv__top', { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power2.inOut' })
        .from('.tv__qr', { scale: 0.4, rotate: -12, opacity: 0, duration: 0.55, ease: 'back.out(2.2)' }, '-=0.35')
        .from('.tv__top > :not(.tv__qr):not(.tv__notch)', { y: 14, opacity: 0, stagger: 0.07, duration: 0.4 }, '-=0.25')
        .from('.tv__stub', { y: -40, rotate: -4, opacity: 0, duration: 0.6, ease: 'bounce.out' }, '-=0.15')
        .from('.tv__stub .barcode', { scaleX: 0, transformOrigin: 'left center', duration: 0.5 }, '-=0.2');
    }, ticketRef);
    return () => ctx.revert();
  }, [step, b, reduce]);

  // The whole ticket must be visible at once: on short phones it is scaled down (CSS zoom, so the
  // layout shrinks with it) to the height left between the page header and the bottom menu.
  useLayoutEffect(() => {
    const el = ticketRef.current;
    if (step !== 1 || !el) return;
    const fit = () => {
      el.style.zoom = '';
      const natural = el.offsetHeight;
      let top = 0;
      for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
      const bar = document.querySelector('.tabbar');
      const barTop = bar ? bar.getBoundingClientRect().top : innerHeight;
      const bottom = barTop > innerHeight / 2 ? barTop : innerHeight;
      const room = bottom - top - 14;
      if (natural > 0 && room < natural) el.style.zoom = String(Math.max(0.55, room / natural));
    };
    fit();
    // header, fonts and the enter animation settle a moment later: measure again then
    const raf = requestAnimationFrame(fit);
    const late = setTimeout(fit, 450);
    document.fonts?.ready.then(fit);
    addEventListener('resize', fit);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(late);
      removeEventListener('resize', fit);
    };
  }, [step, b]);

  return (
    <div className="page preview-page">
      <PageHeader back title={step === 1 ? 'Ticket Preview' : 'Your Tickets'} />
      {booking.isLoading && <Loader />}
      {booking.isError && <ErrorState error={booking.error} />}
      {b && (
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div key="p1" className="preview-page__one" initial={{ opacity: 0, rotateY: -25, scale: 0.92 }} animate={{ opacity: 1, rotateY: 0, scale: 1 }} exit={{ opacity: 0, rotateY: 25, scale: 0.92 }} transition={{ type: 'spring', stiffness: 160, damping: 20 }} style={{ transformPerspective: 1200 }}>
              <TiltCard max={8} className="preview-page__tilt">
                <div ref={ticketRef}>
                <TicketVertical
                  code={b.tickets[0].code}
                  ticketName={b.competition.category.toUpperCase() + ' TICKET'}
                  eventName={b.competition.title.toUpperCase()}
                  holder={b.tickets[0].holderName}
                  details={ticketDetails(b.competition.venue, b.competition.startsAt, b.tickets[0].gate, b.tickets[0].seat, b.tickets[0].ticketClass)}
                />
                </div>
              </TiltCard>
            </motion.div>
          ) : (
            <motion.div key="p2" className="preview-page__list" initial="hidden" animate="show" exit={{ opacity: 0 }} variants={{ show: { transition: { staggerChildren: 0.12 } } }}>
              {b.tickets.map((t) => (
                <motion.div key={t.id} variants={{ hidden: { opacity: 0, x: 80, rotateY: -30 }, show: { opacity: 1, x: 0, rotateY: 0 } }} style={{ transformPerspective: 1000 }}>
                  <TicketStrip code={t.code} ticketName={b.competition.category.toUpperCase() + ' TICKET'} eventName={b.competition.title} holder={t.holderName} gate={t.gate} seat={t.seat} time={clock(b.competition.startsAt)} ticketClass={t.ticketClass} />
                </motion.div>
              ))}
              <p className="t-sm t-muted t-center">
                {b.persons} ticket(s) · {b.totalCAP} CAP paid · Booking {b.code}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      )}
      {b && (
        <button className="btn btn--accent btn--sm page-next" onClick={() => (step === 1 ? setStep(2) : navigate('/mailbox'))}>
          {step === 1 ? 'Next' : 'Done'}
        </button>
      )}
    </div>
  );
}
