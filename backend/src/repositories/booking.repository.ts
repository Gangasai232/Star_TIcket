import { randomUUID } from 'node:crypto';
import type { AppDatabase } from '../db/database';
import type { BookingRecord, BookingWithEvent, EventRecord } from '../types/models';
import { mapEventRow } from './event.repository';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: 'confirmed' | 'cancelled';
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
  unit_ticket_price: number;
}

function mapBookingRow(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status
  };
}

function mapBookingWithEventRow(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...mapBookingRow(row),
    eventCode: row.event_code,
    eventName: row.event_name,
    venue: row.venue,
    category: row.category,
    eventDateTime: row.event_date_time,
    unitTicketPrice: row.unit_ticket_price
  };
}

export class BookingRepository {
  constructor(private readonly db: AppDatabase) {}

  findById(id: string): BookingRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(id) as BookingRow | undefined;
    return row ? mapBookingRow(row) : undefined;
  }

  findByUserIdWithEvent(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
           b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
           e.event_code, e.name AS event_name, e.venue, e.category,
           e.date_time AS event_date_time, e.ticket_price AS unit_ticket_price
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`
      )
      .all(userId) as BookingWithEventRow[];

    return rows.map(mapBookingWithEventRow);
  }

  /**
   * Atomically validates event timing & availability, deducts seats, and records the booking.
   */
  createBookingAtomic(
    userId: string,
    eventId: string,
    tickets: number,
    nowIso: string
  ): { booking: BookingRecord; event: EventRecord } {
    const runTx = this.db.transaction(() => {
      const eventRow = this.db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as
        | Parameters<typeof mapEventRow>[0]
        | undefined;

      if (!eventRow) {
        throw new NotFoundError('Event not found');
      }

      if (Date.parse(eventRow.date_time) <= Date.parse(nowIso)) {
        throw new BadRequestError('Cannot book tickets for a past or already started event');
      }

      if (eventRow.seats_available < tickets) {
        throw new BadRequestError(
          `Not enough seats available. Requested ${tickets}, only ${eventRow.seats_available} remaining.`
        );
      }

      const updateResult = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?, updated_at = ?
           WHERE id = ? AND seats_available >= ?`
        )
        .run(tickets, nowIso, eventId, tickets);

      if (updateResult.changes === 0) {
        throw new BadRequestError('Not enough seats available');
      }

      const bookingId = randomUUID();
      const totalPrice = Number((eventRow.ticket_price * tickets).toFixed(2));

      this.db
        .prepare(
          `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(bookingId, userId, eventId, tickets, totalPrice, nowIso);

      const booking = this.findById(bookingId)!;
      const updatedEventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(eventId) as Parameters<typeof mapEventRow>[0];

      return { booking, event: mapEventRow(updatedEventRow) };
    });

    return runTx();
  }

  /**
   * Atomically validates booking ownership, status, and event start time,
   * marks the booking cancelled, and restores seats to the event.
   */
  cancelBookingAtomic(bookingId: string, userId: string, nowIso: string): BookingRecord {
    const runTx = this.db.transaction(() => {
      const bookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(bookingId) as BookingRow | undefined;

      if (!bookingRow) {
        throw new NotFoundError('Booking not found');
      }

      if (bookingRow.user_id !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }

      if (bookingRow.status === 'cancelled') {
        throw new BadRequestError('Booking is already cancelled');
      }

      const eventRow = this.db
        .prepare('SELECT date_time FROM events WHERE id = ?')
        .get(bookingRow.event_id) as { date_time: string } | undefined;

      if (!eventRow) {
        throw new NotFoundError('Associated event not found');
      }

      if (Date.parse(eventRow.date_time) <= Date.parse(nowIso)) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      this.db
        .prepare(`UPDATE bookings SET status = 'cancelled' WHERE id = ?`)
        .run(bookingId);

      this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available + ?, updated_at = ?
           WHERE id = ?`
        )
        .run(bookingRow.tickets, nowIso, bookingRow.event_id);

      return this.findById(bookingId)!;
    });

    return runTx();
  }
}
