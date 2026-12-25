import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, Loader } from '../../components/common/States';
import { Icon } from '../../components/common/Icon';
import { longDate } from '../../utils/format';

interface Verify {
  kind: 'ticket' | 'participation';
  valid: boolean;
  code: string;
  holderName: string;
  gate?: string;
  seat?: string;
  ticketClass?: string;
  competition: { title: string; slug: string; startsAt: string; venue: string };
  bookingId?: string;
  participationId?: string;
}

/** Target of every QR code: confirms a ticket / pass is genuine (holder or admin only). */
export default function TicketVerifyPage() {
  const { code = '' } = useParams();
  const q = useQuery({ queryKey: ['verify', code], queryFn: () => api.get<Verify>(`/tickets/${code}`) });
  const v = q.data;
  return (
    <div className="page">
      <PageHeader back title="Verify Ticket" />
      <div className="px" style={{ maxWidth: 520, margin: '0 auto' }}>
        {q.isLoading && <Loader />}
        {q.isError && <ErrorState error={q.error} />}
        {v && (
          <div className="card verify">
            <div className={v.valid ? 'verify__ok' : 'verify__bad'}>
              <Icon name={v.valid ? 'check-circle' : 'alert'} size={40} />
              <h2 className="display">{v.valid ? 'Valid' : 'Not valid'} {v.kind === 'ticket' ? 'ticket' : 'participant pass'}</h2>
            </div>
            <dl>
              <dt>Code</dt>
              <dd>{v.code}</dd>
              <dt>Holder</dt>
              <dd>{v.holderName}</dd>
              <dt>Event</dt>
              <dd>
                <Link to={`/competitions/${v.competition.slug}`}>{v.competition.title}</Link>
              </dd>
              <dt>When</dt>
              <dd>{longDate(v.competition.startsAt)}</dd>
              <dt>Venue</dt>
              <dd>{v.competition.venue}</dd>
              {v.gate && (
                <>
                  <dt>Gate / Seat / Class</dt>
                  <dd>
                    {v.gate} / {v.seat} / {v.ticketClass}
                  </dd>
                </>
              )}
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
