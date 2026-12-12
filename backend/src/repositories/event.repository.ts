import { randomUUID } from 'node:crypto';
import type { AppDatabase } from '../db/database';
import type { EventRecord } from '../types/models';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventData = Partial<CreateEventData>;

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  nowIso: string;
}

export function mapEventRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class EventRepository {
  constructor(private readonly db: AppDatabase) {}

  findById(id: string): EventRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;
    return row ? mapEventRow(row) : undefined;
  }

  findByCode(eventCode: string): EventRecord | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ?')
      .get(eventCode.trim()) as EventRow | undefined;
    return row ? mapEventRow(row) : undefined;
  }

  findUpcoming(nowIso: string, includePast = false): EventRecord[] {
    const query = includePast
      ? 'SELECT * FROM events ORDER BY date_time ASC'
      : 'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC';
    const rows = (includePast
      ? this.db.prepare(query).all()
      : this.db.prepare(query).all(nowIso)) as EventRow[];
    return rows.map(mapEventRow);
  }

  search(filters: EventSearchFilters): EventRecord[] {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(filters.nowIso);
    }

    if (filters.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.trim().toLowerCase()}%`);
    }

    if (filters.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.trim().toLowerCase()}%`);
    }

    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.trim().toLowerCase());
    }

    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];

    return rows.map(mapEventRow);
  }

  create(data: CreateEventData): EventRecord {
    const id = randomUUID();
    const nowIso = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO events (
          id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        data.eventCode.trim(),
        data.name.trim(),
        data.venue.trim(),
        data.category.trim().toLowerCase(),
        new Date(data.dateTime).toISOString(),
        data.ticketPrice,
        data.seatsAvailable,
        nowIso,
        nowIso
      );

    return this.findById(id)!;
  }

  update(id: string, data: UpdateEventData): EventRecord | undefined {
    const existing = this.findById(id);
    if (!existing) {
      return undefined;
    }

    const updated = {
      eventCode: data.eventCode !== undefined ? data.eventCode.trim() : existing.eventCode,
      name: data.name !== undefined ? data.name.trim() : existing.name,
      venue: data.venue !== undefined ? data.venue.trim() : existing.venue,
      category: data.category !== undefined ? data.category.trim().toLowerCase() : existing.category,
      dateTime: data.dateTime !== undefined ? new Date(data.dateTime).toISOString() : existing.dateTime,
      ticketPrice: data.ticketPrice !== undefined ? data.ticketPrice : existing.ticketPrice,
      seatsAvailable: data.seatsAvailable !== undefined ? data.seatsAvailable : existing.seatsAvailable,
      updatedAt: new Date().toISOString()
    };

    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
             ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        updated.eventCode,
        updated.name,
        updated.venue,
        updated.category,
        updated.dateTime,
        updated.ticketPrice,
        updated.seatsAvailable,
        updated.updatedAt,
        id
      );

    return this.findById(id);
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  addSeats(id: string, seats: number): EventRecord | undefined {
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?, updated_at = ?
         WHERE id = ?`
      )
      .run(seats, new Date().toISOString(), id);

    if (result.changes === 0) {
      return undefined;
    }
    return this.findById(id);
  }
}
