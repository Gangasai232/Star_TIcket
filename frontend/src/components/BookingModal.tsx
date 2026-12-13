import { useState, type FormEvent } from 'react';
import { Calendar, MapPin, Minus, Plus, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatEventDate, formatEventTime, formatPrice } from '../utils/format';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: string, tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [ticketsRaw, setTicketsRaw] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedTickets = Number(ticketsRaw);
  const validCount =
    Number.isInteger(parsedTickets) && parsedTickets >= 1 && parsedTickets <= event.seatsAvailable;
  const totalAmount = validCount ? parsedTickets * event.ticketPrice : 0;

  const adjustCount = (delta: number) => {
    const current = Number.isInteger(parsedTickets) && parsedTickets >= 1 ? parsedTickets : 1;
    const next = Math.min(Math.max(1, current + delta), event.seatsAvailable);
    setTicketsRaw(String(next));
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(parsedTickets) || parsedTickets < 1) {
      setError('Please enter a whole number of at least 1 ticket.');
      return;
    }
    if (parsedTickets > event.seatsAvailable) {
      setError(`Only ${event.seatsAvailable} seats are available.`);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, parsedTickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#121424] shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 bg-gradient-to-r from-violet-600/25 via-fuchsia-600/15 to-amber-500/20 p-6">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-amber-300">
              {event.eventCode}
            </span>
            <h2 id="booking-modal-title" className="font-display mt-1 text-xl font-bold text-white">
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="space-y-1.5 rounded-2xl border border-white/10 bg-black/25 p-4 text-xs text-slate-300">
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              {event.venue}
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-violet-400" />
              {formatEventDate(event.dateTime)} • {formatEventTime(event.dateTime)}
            </p>
            <p className="pt-1 font-medium text-emerald-300">
              {event.seatsAvailable} seats currently available at {formatPrice(event.ticketPrice)} each
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="ticket-count" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Number of tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease ticket count"
                onClick={() => adjustCount(-1)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-count"
                type="number"
                min={1}
                max={event.seatsAvailable}
                step={1}
                value={ticketsRaw}
                onChange={(e) => {
                  setTicketsRaw(e.target.value);
                  setError(null);
                }}
                className="h-11 flex-1 rounded-xl border border-white/15 bg-black/40 text-center font-display text-lg font-bold text-white focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                aria-label="Increase ticket count"
                onClick={() => adjustCount(1)}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-3.5">
            <span className="text-sm font-medium text-amber-100">Total Amount</span>
            <span className="font-display text-2xl font-bold text-amber-300">
              {formatPrice(totalAmount)}
            </span>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !validCount}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300 disabled:opacity-50"
            >
              <Ticket className="h-4 w-4" />
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
