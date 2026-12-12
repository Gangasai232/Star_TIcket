import { randomUUID } from 'node:crypto';
import type { AppDatabase } from '../db/database';
import type { UserRecord, UserRole } from '../types/models';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

function mapUserRow(row: UserRow): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at
  };
}

export class UserRepository {
  constructor(private readonly db: AppDatabase) {}

  findByEmail(email: string): UserRecord | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as UserRow | undefined;
    return row ? mapUserRow(row) : undefined;
  }

  findById(id: string): UserRecord | undefined {
    const row = this.db
      .prepare('SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?')
      .get(id) as UserRow | undefined;
    return row ? mapUserRow(row) : undefined;
  }

  create(input: { name: string; email: string; passwordHash: string; role?: UserRole }): UserRecord {
    const id = randomUUID();
    const normalizedEmail = input.email.trim().toLowerCase();
    const role: UserRole = input.role ?? 'user';

    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(id, input.name.trim(), normalizedEmail, input.passwordHash, role);

    const created = this.findById(id);
    if (!created) {
      throw new Error('Failed to load created user');
    }
    return created;
  }
}
