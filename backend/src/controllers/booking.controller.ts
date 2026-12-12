import type { NextFunction, Request, Response } from 'express';
import { BookingService } from '../services/booking.service';
import { getParam } from '../utils/request';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const result = this.bookingService.bookTickets(req.user!.userId, getParam(req, 'id'), req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  addSeats = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const event = this.bookingService.addSeatsToEvent(getParam(req, 'id'), req.body);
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
      const booking = this.bookingService.cancelBooking(getParam(req, 'id'), req.user!.userId);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
