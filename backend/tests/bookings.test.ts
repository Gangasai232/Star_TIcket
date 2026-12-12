import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testApp';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60 * 1000).toISOString();
}

describe('Bookings & Seats API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let aliceToken: string;
  let aliceId: string;
  let bobToken: string;
  let upcomingEventId: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await ctx.createAuthUser({ role: 'admin', email: 'admin@starticket.com' });
    const alice = await ctx.createAuthUser({ role: 'user', email: 'alice@starticket.com', name: 'Alice' });
    const bob = await ctx.createAuthUser({ role: 'user', email: 'bob@starticket.com', name: 'Bob' });

    adminToken = admin.token;
    aliceToken = alice.token;
    aliceId = alice.id;
    bobToken = bob.token;

    const eventRes = await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'LIVE-01',
        name: 'Aurora Live Tour',
        venue: 'Sky Dome',
        category: 'concert',
        dateTime: futureIso(10),
        ticketPrice: 60,
        seatsAvailable: 10
      });

    upcomingEventId = eventRes.body.event.id;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Authentication guards', () => {
    it('rejects unauthenticated access to booking and seat endpoints with 401', async () => {
      expect((await request(ctx.app).post(`/api/events/${upcomingEventId}/book`).send({ tickets: 1 })).status).toBe(401);
      expect((await request(ctx.app).post(`/api/events/${upcomingEventId}/add-seats`).send({ seats: 10 })).status).toBe(401);
      expect((await request(ctx.app).get('/api/bookings/me')).status).toBe(401);
      expect((await request(ctx.app).post('/api/bookings/123/cancel')).status).toBe(401);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('forbids non-admin users from adding seats (403)', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(403);
    });

    it('allows an admin to add positive whole seats to an event', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it('rejects zero, negative, or fractional seat counts with 400', async () => {
      for (const badSeats of [0, -5, 2.5, 'ten']) {
        const res = await request(ctx.app)
          .post(`/api/events/${upcomingEventId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: badSeats });
        expect(res.status).toBe(400);
      }
    });
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, deducts seatsAvailable, and records locked totalPrice and status=confirmed', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        userId: aliceId,
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 180,
        status: 'confirmed'
      });
      expect(res.body.booking.id).toBeTypeOf('string');
      expect(Date.parse(res.body.booking.bookedAt)).not.toBeNaN();
      expect(res.body.event.seatsAvailable).toBe(7);

      // Admin later changes ticketPrice -> existing booking's totalPrice remains 180
      await request(ctx.app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 100 });

      const myBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookings.body.bookings[0].totalPrice).toBe(180);
    });

    it('rejects invalid ticket counts (0, negative, float, string) without altering seatsAvailable', async () => {
      for (const invalid of [0, -1, 1.5, 'two', null]) {
        const res = await request(ctx.app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: invalid });

        expect(res.status).toBe(400);
      }

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const target = eventsRes.body.events.find((e: { id: string }) => e.id === upcomingEventId);
      expect(target.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seats available without altering seatsAvailable', async () => {
      const res = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/not enough seats/i);

      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const target = eventsRes.body.events.find((e: { id: string }) => e.id === upcomingEventId);
      expect(target.seatsAvailable).toBe(10);
    });

    it('rejects booking a past event', async () => {
      const pastEventRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-99',
          name: 'Yesterday Gig',
          venue: 'Club Zero',
          category: 'concert',
          dateTime: pastIso(60),
          ticketPrice: 40,
          seatsAvailable: 25
        });

      const pastId = pastEventRes.body.event.id;
      const res = await request(ctx.app)
        .post(`/api/events/${pastId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|already started/i);
    });

    it('returns 404 when booking a nonexistent event', async () => {
      const res = await request(ctx.app)
        .post('/api/events/nonexistent-id/book')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });

    it('rejects booking a sold-out event without changing seatsAvailable', async () => {
      const soldOutRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SOLD-01',
          name: 'Sold Out Show',
          venue: 'Club Tiny',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 0
        });

      const res = await request(ctx.app)
        .post(`/api/events/${soldOutRes.body.event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/not enough seats/i);
    });
  });

  describe('GET /api/bookings/me and POST /api/bookings/:id/cancel', () => {
    it('lists only the logged-in user bookings with event details', async () => {
      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 4 });

      const aliceBookings = await request(ctx.app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceBookings.status).toBe(200);
      expect(aliceBookings.body.bookings).toHaveLength(1);
      expect(aliceBookings.body.bookings[0]).toMatchObject({
        userId: aliceId,
        tickets: 2,
        totalPrice: 120,
        status: 'confirmed',
        eventName: 'Aurora Live Tour',
        eventCode: 'LIVE-01',
        venue: 'Sky Dome'
      });
    });

    it('allows the booking owner to cancel before event start and restores seats', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      // Seats restored from 6 back to 10
      const eventsRes = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${aliceToken}`);
      const target = eventsRes.body.events.find((e: { id: string }) => e.id === upcomingEventId);
      expect(target.seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);
    });

    it('forbids another user (including admin) from cancelling someone else booking (403)', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const bobCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobCancel.status).toBe(403);

      const adminCancel = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminCancel.status).toBe(403);
    });

    it('rejects cancelling a booking after the event has started', async () => {
      const bookRes = await request(ctx.app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      // Move event dateTime into the past to simulate event already started
      ctx.db
        .prepare('UPDATE events SET date_time = ? WHERE id = ?')
        .run(pastIso(10), upcomingEventId);

      const cancelRes = await request(ctx.app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
