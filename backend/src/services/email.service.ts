import nodemailer, { type Transporter } from 'nodemailer';
import QRCode from 'qrcode';
import { env } from '../config/env';
import { logger } from '../config/logger';

/**
 * Real e-mail delivery (SMTP, e.g. Gmail with an App Password). Off unless SMTP_HOST, SMTP_USER and
 * SMTP_PASS are set. Callers get an honest result: { sent: true } only when the SMTP server accepted
 * the message, never a simulated success. A failure never breaks the booking itself; it is logged
 * and reported back so the app can say the e-mail did not go out.
 */
export interface EmailResult {
  sent: boolean;
  reason?: 'not-configured' | 'failed';
}

let transporter: Transporter | null = null;
export const emailEnabled = () => Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
const appUrl = () => (env.APP_URL || env.clientOrigins[0] || '').replace(/\/+$/, '');

function transport() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transporter;
}

interface Outgoing {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; cid: string; contentType: string }[];
}

export async function sendEmail(msg: Outgoing): Promise<EmailResult> {
  if (!emailEnabled()) {
    logger.info({ to: msg.to }, 'email skipped: SMTP is not configured');
    return { sent: false, reason: 'not-configured' };
  }
  try {
    await transport().sendMail({ from: env.MAIL_FROM || `Amerigam <${env.SMTP_USER}>`, ...msg });
    return { sent: true };
  } catch (err) {
    logger.error({ err, to: msg.to }, 'email failed');
    return { sent: false, reason: 'failed' };
  }
}

/* ── templates ─────────────────────────────────────────────────────────────────────────────── */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';

/** Dark, palette-only frame shared by every e-mail (tables + inline styles for mail clients). */
function frame(title: string, intro: string, inner: string, cta?: { href: string; label: string }) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head><body style="margin:0;background:#151718;font-family:Arial,Helvetica,sans-serif;color:#F4F1ED">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#151718;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:4px 4px 18px;font-size:26px;font-weight:700;letter-spacing:-0.5px;color:#FFFFFF">amerigam</td></tr>
<tr><td style="background:#242628;border-radius:22px;padding:24px">
<div style="font-size:22px;font-weight:700;color:#FFFFFF;margin:0 0 8px">${esc(title)}</div>
<div style="font-size:15px;line-height:1.55;color:#A5A5A5;margin:0 0 20px">${intro}</div>
${inner}
${cta ? `<div style="text-align:center;margin-top:22px"><a href="${cta.href}" style="display:inline-block;background:#C9313B;color:#FFFFFF;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px">${esc(cta.label)}</a></div>` : ''}
</td></tr>
<tr><td style="padding:18px 4px;font-size:12px;color:#A5A5A5;text-align:center">You received this because you booked on Amerigam. Show the QR code at the gate.</td></tr>
</table></td></tr></table></body></html>`;
}

async function qr(code: string) {
  return QRCode.toBuffer(`${appUrl()}/tickets/${code}`, { margin: 1, width: 360, errorCorrectionLevel: 'M', color: { dark: '#151718', light: '#FFFFFF' } });
}

export interface TicketEmailInput {
  to: string;
  name: string;
  bookingCode: string;
  bookingId: string;
  competition: { title: string; startsAt: string; venue: string };
  tickets: { code: string; holderName: string; gate: string; seat: string; ticketClass: string }[];
  totalCAP: number;
}

export async function sendTicketEmail(t: TicketEmailInput): Promise<EmailResult> {
  if (!emailEnabled()) return sendEmail({ to: t.to, subject: '', html: '', text: '' });
  const images = await Promise.all(t.tickets.map(async (k) => ({ filename: `ticket-${k.code}.png`, content: await qr(k.code), cid: `qr-${k.code}@amerigam`, contentType: 'image/png' })));
  const rows = t.tickets
    .map(
      (k) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#151718;border-radius:18px;margin:0 0 12px">
<tr><td style="padding:16px 18px;vertical-align:top">
<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#C9313B;font-weight:700">Entry pass · ${esc(k.ticketClass)}</div>
<div style="font-size:18px;font-weight:700;color:#FFFFFF;margin:6px 0 10px">${esc(k.holderName)}</div>
<div style="font-size:13px;color:#A5A5A5;line-height:1.7">Gate <b style="color:#F4F1ED">${esc(k.gate)}</b> &nbsp;·&nbsp; Seat <b style="color:#F4F1ED">${esc(k.seat)}</b><br>Code <b style="color:#F4F1ED;letter-spacing:1px">${esc(k.code)}</b></div>
</td><td width="132" style="padding:12px;vertical-align:middle" align="right"><img src="cid:qr-${k.code}@amerigam" width="116" height="116" alt="QR ${esc(k.code)}" style="display:block;border-radius:10px;background:#FFFFFF"></td></tr></table>`,
    )
    .join('');
  const intro = `Hey ${esc(t.name.split(' ')[0])}, your tickets for <b style="color:#F4F1ED">${esc(t.competition.title)}</b> are confirmed.<br>${esc(when(t.competition.startsAt))} · ${esc(t.competition.venue)}`;
  const total = `<div style="font-size:13px;color:#A5A5A5;border-top:1px solid #151718;padding-top:12px;margin-top:6px">Booking <b style="color:#F4F1ED">${esc(t.bookingCode)}</b> · ${t.tickets.length} ticket(s) · Total <b style="color:#F4F1ED">${t.totalCAP} CAP</b></div>`;
  return sendEmail({
    to: t.to,
    subject: `Your ${t.competition.title} tickets are confirmed`,
    html: frame('Your tickets are ready', intro, rows + total, { href: `${appUrl()}/bookings/${t.bookingId}`, label: 'View tickets in Amerigam' }),
    text: `Your tickets for ${t.competition.title} are confirmed.\n${when(t.competition.startsAt)} · ${t.competition.venue}\n\n${t.tickets
      .map((k) => `${k.holderName} — Gate ${k.gate}, Seat ${k.seat}, Code ${k.code}: ${appUrl()}/tickets/${k.code}`)
      .join('\n')}\n\nBooking ${t.bookingCode} · Total ${t.totalCAP} CAP\n${appUrl()}/bookings/${t.bookingId}`,
    attachments: images,
  });
}

export interface PassEmailInput {
  to: string;
  name: string;
  code: string;
  participationId: string;
  competition: { title: string; startsAt: string; venue: string };
  type: string;
  teamName?: string | null;
}

export async function sendPassEmail(p: PassEmailInput): Promise<EmailResult> {
  if (!emailEnabled()) return sendEmail({ to: p.to, subject: '', html: '', text: '' });
  const image = { filename: `pass-${p.code}.png`, content: await qr(p.code), cid: `qr-${p.code}@amerigam`, contentType: 'image/png' };
  const card = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#151718;border-radius:18px">
<tr><td style="padding:16px 18px;vertical-align:top">
<div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#C9313B;font-weight:700">Participant pass · ${esc(p.type === 'TEAM' ? 'Team' : 'Solo')}</div>
<div style="font-size:18px;font-weight:700;color:#FFFFFF;margin:6px 0 10px">${esc(p.name)}</div>
<div style="font-size:13px;color:#A5A5A5;line-height:1.7">${p.teamName ? `Team <b style="color:#F4F1ED">${esc(p.teamName)}</b><br>` : ''}Code <b style="color:#F4F1ED;letter-spacing:1px">${esc(p.code)}</b></div>
</td><td width="132" style="padding:12px" align="right"><img src="cid:${image.cid}" width="116" height="116" alt="QR ${esc(p.code)}" style="display:block;border-radius:10px;background:#FFFFFF"></td></tr></table>`;
  const intro = `Hi ${esc(p.name.split(' ')[0])}, you are registered for <b style="color:#F4F1ED">${esc(p.competition.title)}</b>.<br>${esc(when(p.competition.startsAt))} · ${esc(p.competition.venue)}`;
  return sendEmail({
    to: p.to,
    subject: `Your ${p.competition.title} participation is confirmed`,
    html: frame('Your participant pass', intro, card, { href: `${appUrl()}/participations/${p.participationId}`, label: 'Open your pass' }),
    text: `You are registered for ${p.competition.title}.\n${when(p.competition.startsAt)} · ${p.competition.venue}\nPass code ${p.code}: ${appUrl()}/participations/${p.participationId}`,
    attachments: [image],
  });
}
