import type { NextFunction, Request, Response } from 'express';
import { BookingService } from '../services/booking.service';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const result = this.bookingService.bookTickets(req.user!.userId, req.params.id, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.bookingService.addSeatsToEvent(req.params.id, req.body);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  myBookings = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const bookings = this.bookingService.getMyBookings(req.user!.userId);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const booking = this.bookingService.cancelBooking(req.params.id, req.user!.userId);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
