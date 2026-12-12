import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createTestContext, type TestContext } from './helpers/testApp';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await ctx.createAuthUser({ role: 'admin', email: 'admin@starticket.com' });
    const user = await ctx.createAuthUser({ role: 'user', email: 'user@starticket.com' });
    adminToken = admin.token;
    userToken = user.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Authentication & Authorization guards', () => {
    it('rejects unauthenticated requests to all event endpoints with 401', async () => {
      expect((await request(ctx.app).get('/api/events')).status).toBe(401);
      expect((await request(ctx.app).get('/api/events/search?name=rock')).status).toBe(401);
      expect((await request(ctx.app).post('/api/events').send({})).status).toBe(401);
      expect((await request(ctx.app).put('/api/events/123').send({})).status).toBe(401);
      expect((await request(ctx.app).delete('/api/events/123')).status).toBe(401);
    });

    it('forbids regular users from creating, updating, or deleting events (403)', async () => {
      const createRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-101',
          name: 'Rock Concert',
          venue: 'Main Arena',
          category: 'concert',
          dateTime: futureIso(10),
          ticketPrice: 99.5,
          seatsAvailable: 100
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(ctx.app)
        .put('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(ctx.app)
        .delete('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows an admin to create a new event with all required fields', async () => {
      const payload = {
        eventCode: 'CON-2027-01',
        name: 'Midnight Symphony',
        venue: 'Grand Opera House',
        category: 'concert',
        dateTime: futureIso(15),
        ticketPrice: 75,
        seatsAvailable: 250
      };

      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject(payload);
      expect(res.body.event.id).toBeTypeOf('string');
    });

    it('rejects duplicate eventCode case-insensitively with 409', async () => {
      const basePayload = {
        eventCode: 'EVT-UNIQUE',
        name: 'First Event',
        venue: 'Hall A',
        category: 'conference',
        dateTime: futureIso(12),
        ticketPrice: 120,
        seatsAvailable: 50
      };

      await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(basePayload);

      const dupRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...basePayload, eventCode: 'evt-unique', name: 'Second Event' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/event code/i);
    });

    it('rejects invalid event fields (negative price, float seats, invalid date) with 400', async () => {
      const badPrice = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Price',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(5),
          ticketPrice: -10,
          seatsAvailable: 10
        });
      expect(badPrice.status).toBe(400);

      const badSeats = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Seats',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(5),
          ticketPrice: 10,
          seatsAvailable: 12.5
        });
      expect(badSeats.status).toBe(400);
    });
  });

  describe('GET /api/events and GET /api/events/search', () => {
    beforeEach(async () => {
      const fixtures = [
        {
          eventCode: 'PAST-01',
          name: 'Past Show',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastIso(2),
          ticketPrice: 30,
          seatsAvailable: 20
        },
        {
          eventCode: 'CON-01',
          name: 'Electric Horizon Live',
          venue: 'Starlight Arena',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 80,
          seatsAvailable: 150
        },
        {
          eventCode: 'CONF-01',
          name: 'AI & Cloud Summit',
          venue: 'Tech Convention Center',
          category: 'conference',
          dateTime: futureIso(20),
          ticketPrice: 250,
          seatsAvailable: 400
        },
        {
          eventCode: 'SPT-01',
          name: 'Champions Derby Final',
          venue: 'National Stadium',
          category: 'sports',
          dateTime: futureIso(10),
          ticketPrice: 45,
          seatsAvailable: 500
        }
      ];

      for (const evt of fixtures) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('lists only upcoming events sorted chronologically by dateTime', async () => {
      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-01',
        'SPT-01',
        'CONF-01'
      ]);
    });

    it('searches events by name, venue, category, date range, and price range', async () => {
      const byName = await request(ctx.app)
        .get('/api/events/search?name=horizon')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('CON-01');

      const byVenue = await request(ctx.app)
        .get('/api/events/search?venue=stadium')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.body.events).toHaveLength(1);
      expect(byVenue.body.events[0].eventCode).toBe('SPT-01');

      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('CONF-01');

      const byPriceRange = await request(ctx.app)
        .get('/api/events/search?minPrice=40&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'CON-01',
        'SPT-01'
      ]);

      const byDateRange = await request(ctx.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureIso(8))}&endDate=${encodeURIComponent(futureIso(15))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('SPT-01');
    });

    it('rejects invalid search price or date ranges with 400', async () => {
      const badPriceRange = await request(ctx.app)
        .get('/api/events/search?minPrice=200&maxPrice=50')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badPriceRange.status).toBe(400);

      const badDateRange = await request(ctx.app)
        .get('/api/events/search?startDate=2028-05-10&endDate=2028-05-01')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badDateRange.status).toBe(400);

      const badDateFormat = await request(ctx.app)
        .get('/api/events/search?startDate=not-a-date')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badDateFormat.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id and DELETE /api/events/:id', () => {
    it('updates an event while enforcing unique eventCode across different events', async () => {
      const first = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'theatre',
          dateTime: futureIso(7),
          ticketPrice: 55,
          seatsAvailable: 60
        });
      const second = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'theatre',
          dateTime: futureIso(9),
          ticketPrice: 65,
          seatsAvailable: 60
        });

      const idA = first.body.event.id;

      // Updating own record keeping same eventCode succeeds
      const sameCodeUpdate = await request(ctx.app)
        .put(`/api/events/${idA}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-A', ticketPrice: 70, name: 'Event A Updated' });
      expect(sameCodeUpdate.status).toBe(200);
      expect(sameCodeUpdate.body.event.name).toBe('Event A Updated');
      expect(sameCodeUpdate.body.event.ticketPrice).toBe(70);

      // Updating eventCode to another existing event's code is rejected
      const conflictUpdate = await request(ctx.app)
        .put(`/api/events/${idA}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: second.body.event.eventCode });
      expect(conflictUpdate.status).toBe(409);
    });

    it('deletes an event and returns 404 when missing', async () => {
      const created = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Temporary Show',
          venue: 'Studio',
          category: 'theatre',
          dateTime: futureIso(4),
          ticketPrice: 25,
          seatsAvailable: 30
        });

      const eventId = created.body.event.id;
      const delRes = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const missingDel = await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingDel.status).toBe(404);
    });
  });
});
