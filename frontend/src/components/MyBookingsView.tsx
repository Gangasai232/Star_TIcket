import { useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatEventDate, formatEventTime, formatPrice, isPastDate } from '../utils/format';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onExploreClick: () => void;
}

export function MyBookingsView({
  bookings,
  loading,
  onCancelBooking,
  onExploreClick
}: MyBookingsViewProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((n) => (
          <div key={n} className="h-36 animate-pulse rounded-2xl border border-white/10 bg-white/5" />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/15 bg-[#111320]/70 px-6 py-16 text-center">
        <Ticket className="mx-auto h-10 w-10 text-amber-400" />
        <h2 className="font-display mt-4 text-2xl font-bold text-white">No bookings yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          Your confirmed event passes will appear here like digital wallet stubs once you book a seat.
        </p>
        <button
          type="button"
          onClick={onExploreClick}
          className="mt-6 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
        >
          Explore Upcoming Events
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const isConfirmed = booking.status === 'confirmed';
        const eventStarted = isPastDate(booking.eventDateTime);
        const canCancel = isConfirmed && !eventStarted;

        return (
          <article
            key={booking.id}
            className="grid overflow-hidden rounded-2xl border border-white/10 bg-[#121422]/90 shadow-lg md:grid-cols-12"
          >
            <div className="space-y-3 p-5 md:col-span-8 md:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs text-amber-300">
                  {booking.eventCode}
                </span>
                {isConfirmed ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirmed
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-200">
                    <XCircle className="h-3.5 w-3.5" />
                    Cancelled
                  </span>
                )}
                {eventStarted && isConfirmed && (
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
                    Event Started
                  </span>
                )}
              </div>

              <h3 className="font-display text-xl font-bold text-white">{booking.eventName}</h3>

              <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-amber-400" />
                  {booking.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-violet-400" />
                  {formatEventDate(booking.eventDateTime)} at {formatEventTime(booking.eventDateTime)}
                </span>
              </div>

              <p className="text-[11px] text-slate-400">
                Booked on {formatEventDate(booking.bookedAt)} at {formatEventTime(booking.bookedAt)}
              </p>
            </div>

            <div className="flex flex-col justify-between border-t border-dashed border-white/15 bg-black/25 p-5 md:col-span-4 md:border-l md:border-t-0 md:p-6">
              <div className="flex items-baseline justify-between md:block">
                <div>
                  <span className="text-xs uppercase tracking-wider text-slate-400">
                    {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'}
                  </span>
                  <p className="font-display text-2xl font-bold text-white">
                    {formatPrice(booking.totalPrice)}
                  </p>
                </div>
                <p className="text-xs text-slate-400 md:mt-1">
                  {formatPrice(booking.unitTicketPrice)} each
                </p>
              </div>

              <div className="mt-4">
                {canCancel ? (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="w-full rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                ) : (
                  <span className="block text-center text-xs font-medium text-slate-500">
                    {isConfirmed ? 'Cancellation closed (event started)' : 'Seats returned to inventory'}
                  </span>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
