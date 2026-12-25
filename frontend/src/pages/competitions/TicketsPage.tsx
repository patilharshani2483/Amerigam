import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { Booking, Participation } from '../../types';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState, ErrorState, Loader } from '../../components/common/States';
import { TicketStrip } from '../../components/competitions/TicketStrip';
import { Reveal } from '../../components/animations/Reveal';
import { clock } from '../../utils/format';

/** All of the signed-in user's tickets and participant passes. */
export default function TicketsPage() {
  const q = useQuery({ queryKey: ['my-tickets'], queryFn: () => api.get<{ bookings: Booking[]; participations: Participation[] }>('/tickets/mine') });
  return (
    <div className="page">
      <PageHeader back title="My Tickets" />
      <div className="px stack gap-4">
        {q.isLoading && <Loader />}
        {q.isError && <ErrorState error={q.error} />}
        {q.data && !q.data.bookings.length && !q.data.participations.length && (
          <EmptyState icon="ticket" title="No tickets yet" action={<Link className="btn btn--accent" to="/competitions">Browse competitions</Link>} />
        )}
        {q.data?.bookings.map((b) => (
          <Reveal key={b.id} className="stack gap-2">
            <Link to={`/bookings/${b.id}`} className="t-sm t-muted">
              {b.competition.title} · {b.persons} ticket(s)
            </Link>
            {b.tickets.map((t) => (
              <TicketStrip key={t.id} code={t.code} ticketName={b.competition.category.toUpperCase() + ' TICKET'} eventName={b.competition.title} holder={t.holderName} gate={t.gate} seat={t.seat} time={clock(b.competition.startsAt)} ticketClass={t.ticketClass} />
            ))}
          </Reveal>
        ))}
        {q.data?.participations.map((p) => (
          <Reveal key={p.id}>
            <Link to={`/participations/${p.id}`} className="card row gap-3" style={{ padding: 16 }}>
              <b className="grow">{p.competition.title}</b>
              <span className="chip">Pass {p.code}</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
