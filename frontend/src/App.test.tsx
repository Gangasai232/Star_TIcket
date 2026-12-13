import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { apiClient } from './api/client';
import type { BookingItem, EventItem, User } from './types';

vi.mock('./api/client', async () => {
  const actual = await vi.importActual<typeof import('./api/client')>('./api/client');
  return {
    ...actual,
    apiClient: {
      register: vi.fn(),
      login: vi.fn(),
      getEvents: vi.fn(),
      searchEvents: vi.fn(),
      createEvent: vi.fn(),
      updateEvent: vi.fn(),
      deleteEvent: vi.fn(),
      bookTickets: vi.fn(),
      addSeats: vi.fn(),
      getMyBookings: vi.fn(),
      cancelBooking: vi.fn()
    }
  };
});

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const regularUser: User = {
  id: 'u-1',
  name: 'Alex Rivera',
  email: 'alex@starticket.com',
  role: 'user',
  createdAt: new Date().toISOString()
};

const adminUser: User = {
  id: 'u-admin',
  name: 'Star Admin',
  email: 'admin@starticket.com',
  role: 'admin',
  createdAt: new Date().toISOString()
};

const sampleEvents: EventItem[] = [
  {
    id: 'e-1',
    eventCode: 'CON-101',
    name: 'Neon Horizons Live',
    venue: 'Starlight Dome',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: 80,
    seatsAvailable: 12,
    createdAt: futureDate,
    updatedAt: futureDate
  },
  {
    id: 'e-2',
    eventCode: 'THE-201',
    name: 'Sold Out Opera',
    venue: 'Grand Theatre',
    category: 'theatre',
    dateTime: futureDate,
    ticketPrice: 110,
    seatsAvailable: 0,
    createdAt: futureDate,
    updatedAt: futureDate
  },
  {
    id: 'e-3',
    eventCode: 'SPT-301',
    name: 'Past Match',
    venue: 'Old Stadium',
    category: 'sports',
    dateTime: pastDate,
    ticketPrice: 50,
    seatsAvailable: 25,
    createdAt: pastDate,
    updatedAt: pastDate
  }
];

describe('Star Ticket Frontend Application', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders login and registration forms when unauthenticated and logs in a user', async () => {
    const user = userEvent.setup();
    vi.mocked(apiClient.login).mockResolvedValueOnce({ token: 'jwt-token', user: regularUser });
    vi.mocked(apiClient.getEvents).mockResolvedValueOnce({ events: sampleEvents });

    render(<App />);

    expect(screen.getByRole('heading', { name: /sign in to star ticket/i })).toBeInTheDocument();

    // Switch to register tab and back
    await user.click(screen.getByRole('tab', { name: /create account/i }));
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /sign in/i }));
    await user.type(screen.getByLabelText(/email address/i), 'alex@starticket.com');
    await user.type(screen.getByLabelText(/password/i), 'User123!');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 3, name: 'Neon Horizons Live' })).toBeInTheDocument();
    });
    expect(apiClient.login).toHaveBeenCalledWith({
      email: 'alex@starticket.com',
      password: 'User123!'
    });
  });

  it('disables Book button for sold-out and already-started events, and books tickets for available events', async () => {
    const user = userEvent.setup();
    localStorage.setItem('star_ticket_token', 'jwt-token');
    localStorage.setItem('star_ticket_user', JSON.stringify(regularUser));

    vi.mocked(apiClient.getEvents).mockResolvedValueOnce({ events: sampleEvents });
    vi.mocked(apiClient.bookTickets).mockResolvedValueOnce({
      booking: {
        id: 'b-1',
        userId: regularUser.id,
        eventId: 'e-1',
        tickets: 2,
        totalPrice: 160,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        eventCode: 'CON-101',
        eventName: 'Neon Horizons Live',
        venue: 'Starlight Dome',
        category: 'concert',
        eventDateTime: futureDate,
        unitTicketPrice: 80
      },
      event: { ...sampleEvents[0], seatsAvailable: 10 }
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 3, name: 'Neon Horizons Live' })).toBeInTheDocument();
    });

    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();

    const startedBtn = screen.getByRole('button', { name: /event started/i });
    expect(startedBtn).toBeDisabled();

    const bookButtons = screen.getAllByRole('button', { name: /book tickets/i });
    await user.click(bookButtons[0]);

    const ticketInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(ticketInput);
    await user.type(ticketInput, '2');

    expect(screen.getByText('$160.00')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(apiClient.bookTickets).toHaveBeenCalledWith('jwt-token', 'e-1', 2);
    });
  });

  it('displays My Bookings and lets the user cancel a confirmed upcoming booking', async () => {
    const user = userEvent.setup();
    localStorage.setItem('star_ticket_token', 'jwt-token');
    localStorage.setItem('star_ticket_user', JSON.stringify(regularUser));

    const initialBooking: BookingItem = {
      id: 'b-10',
      userId: regularUser.id,
      eventId: 'e-1',
      tickets: 2,
      totalPrice: 160,
      bookedAt: new Date().toISOString(),
      status: 'confirmed',
      eventCode: 'CON-101',
      eventName: 'Neon Horizons Live',
      venue: 'Starlight Dome',
      category: 'concert',
      eventDateTime: futureDate,
      unitTicketPrice: 80
    };

    vi.mocked(apiClient.getEvents).mockResolvedValue({ events: sampleEvents });
    vi.mocked(apiClient.getMyBookings).mockResolvedValueOnce({ bookings: [initialBooking] });
    vi.mocked(apiClient.cancelBooking).mockResolvedValueOnce({
      booking: { ...initialBooking, status: 'cancelled' }
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 3, name: 'Neon Horizons Live' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /my bookings/i }));

    await waitFor(() => {
      expect(screen.getByText(/CON-101/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));

    await waitFor(() => {
      expect(apiClient.cancelBooking).toHaveBeenCalledWith('jwt-token', 'b-10');
    });
  });

  it('shows Admin Studio for admin users and allows adding seats', async () => {
    const user = userEvent.setup();
    localStorage.setItem('star_ticket_token', 'admin-token');
    localStorage.setItem('star_ticket_user', JSON.stringify(adminUser));

    vi.mocked(apiClient.getEvents).mockResolvedValue({ events: sampleEvents });
    vi.mocked(apiClient.addSeats).mockResolvedValueOnce({
      event: { ...sampleEvents[1], seatsAvailable: 50 }
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /admin studio/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /admin studio/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /create new event/i })).toBeInTheDocument();
    });

    const addSeatsButtons = screen.getAllByRole('button', { name: /\+50 seats/i });
    await user.click(addSeatsButtons[1]);

    await waitFor(() => {
      expect(apiClient.addSeats).toHaveBeenCalledWith('admin-token', 'e-2', 50);
    });
  });

  it('triggers event search when filtering by category or name', async () => {
    const user = userEvent.setup();
    localStorage.setItem('star_ticket_token', 'jwt-token');
    localStorage.setItem('star_ticket_user', JSON.stringify(regularUser));

    vi.mocked(apiClient.getEvents).mockResolvedValueOnce({ events: sampleEvents });
    vi.mocked(apiClient.searchEvents).mockResolvedValueOnce({ events: [sampleEvents[0]] });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 3, name: 'Neon Horizons Live' })).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/search by event name/i), 'Neon');
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() => {
      expect(apiClient.searchEvents).toHaveBeenCalledWith('jwt-token', expect.objectContaining({ name: 'Neon' }));
    });
  });
});
