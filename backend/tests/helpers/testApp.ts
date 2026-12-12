import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import { initDatabase, type AppDatabase } from '../../src/db/database';
import { createApp } from '../../src/app';
import { UserRepository } from '../../src/repositories/user.repository';
import { hashPassword, signToken } from '../../src/utils/auth';
import type { UserRole } from '../../src/types/models';

export interface TestContext {
  app: Express;
  db: AppDatabase;
  cleanup: () => void;
  createAuthUser: (overrides?: {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
  }) => Promise<{ id: string; email: string; role: UserRole; token: string }>;
}

/**
 * Creates an isolated file-backed SQLite database and Express app instance for tests.
 */
export function createTestContext(): TestContext {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'star-ticket-test-'));
  const dbPath = path.join(tempDir, 'test.db');
  const db = initDatabase(dbPath);
  const app = createApp(db);
  const userRepo = new UserRepository(db);

  return {
    app,
    db,
    createAuthUser: async (overrides = {}) => {
      const role: UserRole = overrides.role ?? 'user';
      const email = overrides.email ?? `${role}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
      const password = overrides.password ?? 'password123';
      const name = overrides.name ?? (role === 'admin' ? 'Admin User' : 'Regular User');
      const passwordHash = await hashPassword(password);
      const user = userRepo.create({ name, email, passwordHash, role });
      const token = signToken({ userId: user.id, email: user.email, role: user.role });
      return { id: user.id, email: user.email, role: user.role, token };
    },
    cleanup: () => {
      db.close();
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  };
}
