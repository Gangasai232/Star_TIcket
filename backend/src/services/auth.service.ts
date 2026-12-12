import { z } from 'zod';
import { UserRepository } from '../repositories/user.repository';
import { hashPassword, signToken, toPublicUser, verifyPassword } from '../utils/auth';
import { ConflictError, UnauthorizedError } from '../utils/errors';
import type { PublicUser } from '../types/models';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be 100 characters or less'),
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long').max(128)
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required')
});

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(private readonly userRepo: UserRepository) {}

  async register(rawInput: unknown): Promise<AuthResponse> {
    const input = registerSchema.parse(rawInput);
    const existing = this.userRepo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    // Public registration always creates a standard 'user' account.
    const user = this.userRepo.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'user'
    });

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return { token, user: toPublicUser(user) };
  }

  async login(rawInput: unknown): Promise<AuthResponse> {
    const input = loginSchema.parse(rawInput);
    const user = this.userRepo.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isMatch = await verifyPassword(input.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return { token, user: toPublicUser(user) };
  }
}
