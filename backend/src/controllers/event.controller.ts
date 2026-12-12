import type { NextFunction, Request, Response } from 'express';
import { EventService } from '../services/event.service';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  list = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const includePast = req.user?.role === 'admin' && req.query.includePast === 'true';
      const events = this.eventService.listUpcomingEvents(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const allowPast = req.user?.role === 'admin';
      const events = this.eventService.searchEvents(req.query, allowPast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  update = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.eventService.updateEvent(req.params.id, req.body);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = (req: Request, res: Response, next: NextFunction): void => {
    try {
      this.eventService.deleteEvent(req.params.id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };
}
