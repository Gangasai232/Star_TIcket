import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'star-ticket-dev-secret-change-in-production',
  databasePath: process.env.DATABASE_PATH
    ? path.resolve(process.env.DATABASE_PATH)
    : path.resolve(__dirname, '../../data/star_ticket.db'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d'
};
