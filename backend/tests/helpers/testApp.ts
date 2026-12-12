import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import { initDatabase, type AppDatabase } from '../../src/db/database';
import { createApp } from '../../src/app';

export interface TestContext {
  app: Express;
  db: AppDatabase;
  cleanup: () => void;
}

/**
 * Creates an isolated file-backed SQLite database and Express app instance for tests.
 */
export function createTestContext(): TestContext {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'star-ticket-test-'));
  const dbPath = path.join(tempDir, 'test.db');
  const db = initDatabase(dbPath);
  const app = createApp(db);

  return {
    app,
    db,
    cleanup: () => {
      db.close();
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  };
}
