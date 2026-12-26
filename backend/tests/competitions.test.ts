import { describe, expect, it } from 'vitest';
import { makeCompetition, newUser, prisma } from './helpers';

const booking = (persons: number) => ({
  persons,
  contactName: 'Ticket Buyer',
  email: 'buyer@test.dev',
  phone: '+91 98765 43210',
  holders: [],
});

describe('competition bookings', () => {
  it('books tickets, debits credits and mails the tickets', async () => {
    const comp = await makeCompetition({ ticketPriceCAP: 200 });
    const { agent, user } = await newUser({ credits: 1000 });
    const res = await agent.post(`/api/competitions/${comp.slug}/bookings`).send(booking(2));
    expect(res.status).toBe(201);
    const tickets = await prisma.ticket.findMany({ where: { bookingId: res.body.data.id } });
    expect(tickets).toHaveLength(2);
    // no SMTP in tests: the response says so instead of pretending the e-mail went out
    expect(res.body.data.emailDelivery).toEqual({ sent: false, reason: 'not-configured', to: 'buyer@test.dev' });
    expect((await prisma.user.findUnique({ where: { id: user.id } }))?.credits).toBe(600);

    const mail = await agent.get('/api/mailbox');
    expect(mail.status).toBe(200);
    expect(mail.body.data.length).toBeGreaterThan(0);

    const verify = await agent.get(`/api/tickets/${tickets[0].code}`);
    expect(verify.status).toBe(200);
    expect(verify.body.data.valid).toBe(true);
  });

  it('refuses a booking without enough credits', async () => {
    const comp = await makeCompetition({ ticketPriceCAP: 500 });
    const { agent, user } = await newUser({ credits: 100 });
    const res = await agent.post(`/api/competitions/${comp.slug}/bookings`).send(booking(1));
    expect(res.status).toBe(402);
    expect((await prisma.user.findUnique({ where: { id: user.id } }))?.credits).toBe(100);
  });

  it('refuses a booking beyond capacity', async () => {
    const comp = await makeCompetition({ capacity: 1, ticketPriceCAP: 10 });
    const { agent } = await newUser();
    const res = await agent.post(`/api/competitions/${comp.slug}/bookings`).send(booking(2));
    expect(res.status).toBe(409);
  });

  it('does not let other users verify a ticket', async () => {
    const comp = await makeCompetition({ ticketPriceCAP: 10 });
    const owner = await newUser();
    const stranger = await newUser();
    const b = await owner.agent.post(`/api/competitions/${comp.slug}/bookings`).send(booking(1));
    const t = await prisma.ticket.findFirstOrThrow({ where: { bookingId: b.body.data.id } });
    expect((await stranger.agent.get(`/api/tickets/${t.code}`)).status).toBe(403);
  });
});
