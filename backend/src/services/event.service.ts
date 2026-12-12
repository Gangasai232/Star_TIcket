import { z } from 'zod';
import { EventRepository } from '../repositories/event.repository';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import type { EventRecord } from '../types/models';

const isoDateSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Please provide a valid date and time');

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(50),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.string().trim().min(1, 'Category is required').max(60),
  dateTime: isoDateSchema,
  ticketPrice: z.number().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.number().int('Seats available must be a whole number').min(0, 'Seats available cannot be negative')
});

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided for update'
);

export const searchEventsSchema = z.object({
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  minPrice: z.string().trim().optional(),
  maxPrice: z.string().trim().optional(),
  includePast: z.string().trim().optional()
});

function normalizeDateBoundary(raw: string | undefined, endOfDay: boolean): string | undefined {
  if (!raw) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return endOfDay ? `${raw}T23:59:59.999Z` : `${raw}T00:00:00.000Z`;
  }
  const parsed = Date.parse(raw);
  if (Number.isNaN(parsed)) {
    throw new BadRequestError(`Invalid date filter: ${raw}`);
  }
  return new Date(parsed).toISOString();
}

function parseOptionalPrice(raw: string | undefined, label: string): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    throw new BadRequestError(`${label} must be a non-negative number`);
  }
  return num;
}

export class EventService {
  constructor(private readonly eventRepo: EventRepository) {}

  createEvent(rawInput: unknown): EventRecord {
    const input = createEventSchema.parse(rawInput);

    const existing = this.eventRepo.findByCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`An event with event code "${input.eventCode}" already exists`);
    }

    return this.eventRepo.create(input);
  }

  listUpcomingEvents(includePast = false): EventRecord[] {
    return this.eventRepo.findUpcoming(new Date().toISOString(), includePast);
  }

  searchEvents(rawQuery: unknown, allowPast = false): EventRecord[] {
    const query = searchEventsSchema.parse(rawQuery);
    const minPrice = parseOptionalPrice(query.minPrice, 'minPrice');
    const maxPrice = parseOptionalPrice(query.maxPrice, 'maxPrice');

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new BadRequestError('minPrice cannot be greater than maxPrice');
    }

    const startDate = normalizeDateBoundary(query.startDate, false);
    const endDate = normalizeDateBoundary(query.endDate, true);

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestError('startDate cannot be after endDate');
    }

    return this.eventRepo.search({
      name: query.name || undefined,
      venue: query.venue || undefined,
      category: query.category || undefined,
      startDate,
      endDate,
      minPrice,
      maxPrice,
      includePast: allowPast && query.includePast === 'true',
      nowIso: new Date().toISOString()
    });
  }

  updateEvent(id: string, rawInput: unknown): EventRecord {
    const existing = this.eventRepo.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const input = updateEventSchema.parse(rawInput);

    if (input.eventCode !== undefined) {
      const codeOwner = this.eventRepo.findByCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`Another event already uses event code "${input.eventCode}"`);
      }
    }

    return this.eventRepo.update(id, input)!;
  }

  deleteEvent(id: string): void {
    const deleted = this.eventRepo.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
