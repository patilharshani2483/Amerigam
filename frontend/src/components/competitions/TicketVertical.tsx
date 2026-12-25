import { QrCode } from './QrCode';
import { Barcode } from './Barcode';
import { absoluteUrl, longDate } from '../../utils/format';

interface Props {
  code: string;
  ticketName: string;
  eventName: string;
  holder: string;
  details: string;
  stubLabel?: string;
}

/** "Ticket Preview" (Preview 1): red ticket with notches, QR, details and ivory barcode stub. */
export function TicketVertical({ code, ticketName, eventName, holder, details, stubLabel }: Props) {
  return (
    <div className="tv">
      <div className="tv__top">
        <span className="tv__notch tv__notch--top" />
        <div className="tv__qr">
          <QrCode value={absoluteUrl(`/tickets/${code}`)} size={104} />
          <span>SCAN HERE!</span>
        </div>
        <div className="tv__dots" />
        <strong className="tv__name">{ticketName}</strong>
        <span className="tv__event">{eventName}</span>
        <div className="tv__dots" />
        <span className="tv__label">DETAIL INFORMATION</span>
        <p className="tv__details">{details}</p>
        <p className="tv__holder">
          <b>NAME</b> <i>{holder.toUpperCase()}</i>
        </p>
        <p className="tv__holder">
          <b>CODE</b> <i>{code}</i>
        </p>
      </div>
      <div className="tv__stub">
        <span className="tv__notch tv__notch--left" />
        <span className="tv__notch tv__notch--right" />
        <strong className="tv__stub-name">{ticketName}</strong>
        <span className="tv__stub-event">{stubLabel ?? eventName}</span>
        <span className="tv__stub-holder">{holder.toUpperCase()}</span>
        <Barcode value={code} height={60} />
      </div>
    </div>
  );
}

export const ticketDetails = (venue: string, startsAt: string, gate: string, seat: string, cls: string) =>
  `${venue} · ${longDate(startsAt)} · Gate ${gate} · Seat ${seat} · Class ${cls}. Arrive 45 minutes early with this pass.`;
