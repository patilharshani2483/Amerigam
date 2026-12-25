import { QrCode } from './QrCode';
import { Barcode } from './Barcode';
import { SmartImage } from '../common/SmartImage';
import { absoluteUrl, longDate } from '../../utils/format';

interface Props {
  code: string;
  event: string;
  posterUrl: string;
  playerName: string;
  match: string;
  startsAt: string;
  venue: string;
}

/** Vertical participant pass (Mail 4 / participation confirmation). */
export function ParticipantPass({ code, event, posterUrl, playerName, match, startsAt, venue }: Props) {
  return (
    <div className="pp">
      <div className="pp__art">
        <SmartImage src={posterUrl} alt={event} />
        <div className="pp__qr">
          <QrCode value={absoluteUrl(`/tickets/${code}`)} size={70} />
          <span>SCAN HERE</span>
        </div>
      </div>
      <div className="pp__body">
        <strong className="pp__title">PARTICIPANT PASS</strong>
        <span className="pp__sub">PLAYER ENTRY</span>
        <dl className="pp__grid">
          <div>
            <dt>EVENT</dt>
            <dd>{event}</dd>
          </div>
          <div>
            <dt>MATCH</dt>
            <dd>{match}</dd>
          </div>
          <div>
            <dt>PLAYER NAME</dt>
            <dd>{playerName.toUpperCase()}</dd>
          </div>
          <div>
            <dt>PLAYER ID</dt>
            <dd>{code}</dd>
          </div>
          <div>
            <dt>DATE</dt>
            <dd>{longDate(startsAt)}</dd>
          </div>
          <div>
            <dt>VENUE</dt>
            <dd>{venue}</dd>
          </div>
        </dl>
      </div>
      <div className="pp__stub">
        <strong>PARTICIPANT PASS</strong>
        <span>{event.toUpperCase()}</span>
        <Barcode value={code} height={40} />
      </div>
    </div>
  );
}
