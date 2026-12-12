import express, { type Express } from 'express';
import cors from 'cors';
import type { AppDatabase } from './db/database';
import { UserRepository } from './repositories/user.repository';
import { EventRepository } from './repositories/event.repository';
import { AuthService } from './services/auth.service';
import { EventService } from './services/event.service';
import { AuthController } from './controllers/auth.controller';
import { EventController } from './controllers/event.controller';
import { createAuthRouter } from './routes/auth.routes';
import { createEventRouter } from './routes/event.routes';
import { errorHandler } from './middleware/error.middleware';

export function createApp(db: AppDatabase): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'star-ticket-api' });
  });

  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);

  const authService = new AuthService(userRepo);
  const eventService = new EventService(eventRepo);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController));

  app.use(errorHandler);
  return app;
}
