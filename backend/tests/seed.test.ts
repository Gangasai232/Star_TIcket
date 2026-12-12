import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createTestContext, type TestContext } from './helpers/testApp';
import { seedDatabaseIfEmpty } from '../src/db/seed';

describe('Database Seeding', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('seeds demo users and events once and stays idempotent on subsequent calls', async () => {
    await seedDatabaseIfEmpty(ctx.db);
    const firstUserCount = (ctx.db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c;
    const firstEventCount = (ctx.db.prepare('SELECT COUNT(*) AS c FROM events').get() as { c: number }).c;

    expect(firstUserCount).toBe(2);
    expect(firstEventCount).toBe(8);

    await seedDatabaseIfEmpty(ctx.db);
    const secondUserCount = (ctx.db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number }).c;
    const secondEventCount = (ctx.db.prepare('SELECT COUNT(*) AS c FROM events').get() as { c: number }).c;

    expect(secondUserCount).toBe(2);
    expect(secondEventCount).toBe(8);
  });
});
