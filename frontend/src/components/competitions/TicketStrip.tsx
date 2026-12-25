import { Barcode } from './Barcode';
import { QrCode } from './QrCode';
import { absoluteUrl, cx } from '../../utils/format';

interface Props {
  code: string;
  ticketName: string;
  eventName: string;
  holder: string;
  gate: string;
  seat: string;
  time: string;
  ticketClass: string;
  withQr?: boolean;
  compact?: boolean;
}

/** Horizontal boarding-pass ticket (Preview 2, Mail 2, Mailbox Home attachment). */
export function TicketStrip({ code, ticketName, eventName, holder, gate, seat, time, ticketClass, withQr = true, compact }: Props) {
  return (
    <div className={cx('ts', compact && 'ts--compact')}>
      <div className="ts__main">
        <span className="ts__notch ts__notch--left" />
        <span className="ts__notch ts__notch--bottom" />
        <strong className="ts__name">{ticketName}</strong>
        <span className="ts__event">{eventName}</span>
        <span className="ts__dots" />
        <span className="ts__label">NAME</span>
        <strong className="ts__holder">{holder.toUpperCase()}</strong>
        <span className="ts__code">
          CODE <b>{code}</b>
        </span>
        <span className="ts__dots" />
        <div className="ts__foot">
          <div className="ts__barcode">
            <Barcode value={code} height={34} />
          </div>
          <dl className="ts__meta">
            <div>
              <dt>GATE</dt>
              <dd>{gate}</dd>
            </div>
            <div>
              <dt>TIME</dt>
              <dd>{time}</dd>
            </div>
            <div>
              <dt>SEAT</dt>
              <dd>{seat}</dd>
            </div>
            <div>
              <dt>CLASS</dt>
              <dd>{ticketClass}</dd>
            </div>
          </dl>
        </div>
      </div>
      <div className="ts__stub">
        {withQr && (
          <>
            <QrCode value={absoluteUrl(`/tickets/${code}`)} size={compact ? 52 : 70} />
            <span>SCAN HERE</span>
          </>
        )}
      </div>
    </div>
  );
}
