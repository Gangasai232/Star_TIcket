import { z } from 'zod';
import { BookingRepository } from '../repositories/booking.repository';
import { EventRepository } from '../repositories/event.repository';
import { NotFoundError } from '../utils/errors';
import type { BookingRecord, BookingWithEvent, EventRecord } from '../types/models';

const positiveWholeNumberSchema = (fieldLabel: string) =>
  z
    .number({ invalid_type_error: `${fieldLabel} must be a whole number` })
    .int(`${fieldLabel} must be a whole number`)
    .min(1, `${fieldLabel} must be at least 1`);

export const bookTicketsSchema = z.object({
  tickets: positiveWholeNumberSchema('Ticket count')
});

export const addSeatsSchema = z.object({
  seats: positiveWholeNumberSchema('Seat count')
});

export class BookingService {
  constructor(
    private readonly bookingRepo: BookingRepository,
    private readonly eventRepo: EventRepository
  ) {}

  bookTickets(
    userId: string,
    eventId: string,
    rawInput: unknown
  ): { booking: BookingRecord; event: EventRecord } {
    const { tickets } = bookTicketsSchema.parse(rawInput);
    return this.bookingRepo.createBookingAtomic(userId, eventId, tickets, new Date().toISOString());
  }

  addSeatsToEvent(eventId: string, rawInput: unknown): EventRecord {
    const { seats } = addSeatsSchema.parse(rawInput);
    const updated = this.eventRepo.addSeats(eventId, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  getMyBookings(userId: string): BookingWithEvent[] {
    return this.bookingRepo.findByUserIdWithEvent(userId);
  }

  cancelBooking(bookingId: string, userId: string): BookingRecord {
    return this.bookingRepo.cancelBookingAtomic(bookingId, userId, new Date().toISOString());
  }
}
