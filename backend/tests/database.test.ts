import { describe, it, expect, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initDatabase } from '../src/db/database';

describe('Database Initialization', () => {
  let tempDir: string;

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('creates a persistent SQLite file on disk with users, events, and bookings tables', () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'star-ticket-db-'));
    const dbPath = path.join(tempDir, 'test.db');

    const db = initDatabase(dbPath);
    try {
      expect(fs.existsSync(dbPath)).toBe(true);

      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
        .all() as Array<{ name: string }>;
      const tableNames = tables.map((t) => t.name);

      expect(tableNames).toContain('users');
      expect(tableNames).toContain('events');
      expect(tableNames).toContain('bookings');

      const fkStatus = db.pragma('foreign_keys', { simple: true });
      expect(fkStatus).toBe(1);
    } finally {
      db.close();
    }
  });

  it('enforces unique event_code constraint at the database level', () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'star-ticket-db-'));
    const dbPath = path.join(tempDir, 'test.db');
    const db = initDatabase(dbPath);

    try {
      const insert = db.prepare(`
        INSERT INTO events (id, event_code, name, venue, category, date_time, ticket_price, seats_available)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      insert.run('evt-1', 'CODE-100', 'Rock Night', 'Arena', 'concert', '2027-05-01T19:00:00.000Z', 50, 100);

      expect(() => {
        insert.run('evt-2', 'code-100', 'Jazz Night', 'Hall', 'concert', '2027-06-01T19:00:00.000Z', 40, 80);
      }).toThrow();
    } finally {
      db.close();
    }
  });
});
