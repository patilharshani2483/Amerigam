import { Link } from 'react-router-dom';
import type { MailAttachment } from '../../types';
import { TicketStrip } from '../competitions/TicketStrip';
import { ParticipantPass } from '../competitions/ParticipantPass';
import { SmartImage } from '../common/SmartImage';
import { Icon } from '../common/Icon';
import { clock } from '../../utils/format';

/** Small inline preview used in the mailbox list (Mailbox Home). */
export function MailAttachmentPreview({ attachment }: { attachment: MailAttachment }) {
  if (attachment.type === 'tickets') {
    const t = attachment.tickets[0];
    return (
      <TicketStrip compact code={t.code} ticketName={attachment.competition.title.split('·')[0].trim()} eventName={attachment.competition.venue} holder={t.holderName} gate={t.gate} seat={t.seat} time={clock(attachment.competition.startsAt)} ticketClass={t.ticketClass} />
    );
  }
  if (attachment.type === 'participation') {
    return attachment.teamSheetUrl ? (
      <SmartImage src={attachment.teamSheetUrl} alt="Team sheet" className="mail-thumb" />
    ) : (
      <SmartImage src={attachment.competition.posterUrl} alt={attachment.competition.title} className="mail-thumb" />
    );
  }
  return attachment.imageUrl ? <SmartImage src={attachment.imageUrl} alt="Shared post" className="mail-thumb" /> : null;
}

/** Full attachment rendering in a mail (Mail 2 tickets + receipt, Mail 3/4 passes, shared posts). */
export function MailAttachmentFull({ attachment }: { attachment: MailAttachment }) {
  if (attachment.type === 'tickets') {
    return (
      <div className="mail-att">
        <div className="mail-att__tickets">
          {attachment.tickets.map((t) => (
            <TicketStrip
              key={t.code}
              code={t.code}
              ticketName={attachment.competition.title.split('·')[0].trim()}
              eventName={attachment.competition.title.split('·')[1]?.trim() ?? attachment.competition.venue}
              holder={t.holderName}
              gate={t.gate}
              seat={t.seat}
              time={clock(attachment.competition.startsAt)}
              ticketClass={t.ticketClass}
            />
          ))}
        </div>
        <div className="receipt">
          <h4>
            <Icon name="receipt" size={26} /> PAYMENT RECEIPT
          </h4>
          <div className="receipt__line">
            <Icon name="ticket" size={22} />
            <span className="grow">{attachment.receipt.item}</span>
            <span>
              {attachment.receipt.quantity} × {attachment.receipt.unitPriceCAP}
            </span>
            <b>{attachment.receipt.totalCAP} CAP</b>
          </div>
          <div className="receipt__total">
            <span>Total Paid</span>
            <span className="receipt__status">
              <Icon name="check-circle" size={18} /> Received
            </span>
          </div>
        </div>
        <Link to={`/bookings/${attachment.bookingId}`} className="btn btn--surface btn--sm" style={{ alignSelf: 'flex-start' }}>
          View tickets
        </Link>
      </div>
    );
  }
  if (attachment.type === 'participation') {
    return (
      <div className="mail-att mail-att--pass">
        <div className="mail-att__pass-row">
          <ParticipantPass
            code={attachment.code}
            event={attachment.competition.title}
            posterUrl={attachment.competition.posterUrl}
            playerName={attachment.participant.fullName}
            match={attachment.participant.teamName ?? attachment.participant.type}
            startsAt={attachment.competition.startsAt}
            venue={attachment.competition.venue}
          />
          {attachment.teamSheetUrl && (
            <div className="mail-att__team">
              <SmartImage src={attachment.teamSheetUrl} alt="Assigned team" />
            </div>
          )}
        </div>
      </div>
    );
  }
  return (
    <Link to={`/post/${attachment.postId}`} className="mail-att mail-att--post">
      {attachment.imageUrl && <SmartImage src={attachment.imageUrl} alt="Shared post" />}
      <div>
        <b>{attachment.author.displayName}</b> <span className="t-muted">@{attachment.author.username}</span>
        <p className="prewrap">{attachment.excerpt}</p>
      </div>
    </Link>
  );
}
