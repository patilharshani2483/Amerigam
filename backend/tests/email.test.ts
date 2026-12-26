import { afterEach, describe, expect, it, vi } from 'vitest';

const sent: any[] = [];
vi.mock('nodemailer', () => ({
  default: { createTransport: () => ({ sendMail: async (m: any) => (sent.push(m), { messageId: 'x' }) }) },
}));

const ticketInput = {
  to: 'fan@example.com',
  name: 'Riya Shah',
  bookingCode: 'BK-123',
  bookingId: 'b1',
  competition: { title: 'Japanese Grand Prix', startsAt: '2027-03-27T06:00:00.000Z', venue: 'Suzuka' },
  tickets: [
    { code: 'ABC1234', holderName: 'Riya Shah', gate: '3', seat: 'A12', ticketClass: 'VIP' },
    { code: 'DEF5678', holderName: 'Riya Shah +1', gate: '3', seat: 'A13', ticketClass: 'VIP' },
  ],
  totalCAP: 600,
};

describe('ticket e-mail', () => {
  afterEach(() => {
    sent.length = 0;
    vi.resetModules();
  });

  it('reports not-configured (and sends nothing) without SMTP settings', async () => {
    const { env } = await import('../src/config/env');
    Object.assign(env, { SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: '' });
    const { sendTicketEmail } = await import('../src/services/email.service');
    expect(await sendTicketEmail(ticketInput)).toEqual({ sent: false, reason: 'not-configured' });
    expect(sent).toHaveLength(0);
  });

  it('sends one message with a QR image per ticket when SMTP is set', async () => {
    const { env } = await import('../src/config/env');
    Object.assign(env, { SMTP_HOST: 'smtp.gmail.com', SMTP_USER: 'me@gmail.com', SMTP_PASS: 'app-password', APP_URL: 'https://amerigam.example' });
    const { sendTicketEmail } = await import('../src/services/email.service');
    expect(await sendTicketEmail(ticketInput)).toEqual({ sent: true });
    expect(sent).toHaveLength(1);
    const m = sent[0];
    expect(m.to).toBe('fan@example.com');
    expect(m.subject).toContain('Japanese Grand Prix');
    expect(m.attachments).toHaveLength(2);
    expect(m.attachments[0].content.subarray(1, 4).toString()).toBe('PNG');
    expect(m.html).toContain('cid:qr-ABC1234@amerigam');
    expect(m.text).toContain('https://amerigam.example/tickets/DEF5678');
    expect(m.html).not.toMatch(/<script/i);
  });
});
