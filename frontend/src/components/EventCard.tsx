import { Calendar, Clock, MapPin, Ticket } from 'lucide-react';
import type { EventItem } from '../types';
import {
  formatEventDate,
  formatEventTime,
  formatPrice,
  getCategoryTheme,
  getDateStub,
  isPastDate
} from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const theme = getCategoryTheme(event.category);
  const stub = getDateStub(event.dateTime);
  const started = isPastDate(event.dateTime);
  const soldOut = event.seatsAvailable <= 0;
  const isDisabled = started || soldOut;
  const fastFilling = !isDisabled && event.seatsAvailable <= 10;

  let buttonLabel = 'Book Tickets';
  if (started) buttonLabel = 'Event Started';
  else if (soldOut) buttonLabel = 'Sold Out';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121422]/90 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/40 hover:shadow-amber-500/10">
      {/* Category visual header inspired by Fever & DICE */}
      <div className={`relative h-36 bg-gradient-to-br ${theme.gradient} p-4`}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.2),transparent_55%)]" />
        <div className="relative flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-md ${theme.badge}`}>
              {theme.label}
            </span>
            <span className="rounded-full bg-black/45 px-2.5 py-0.5 font-mono text-[11px] text-slate-200 backdrop-blur-md">
              {event.eventCode}
            </span>
          </div>

          {/* Tear-away Date Stub */}
          <div className="flex min-w-[52px] flex-col items-center rounded-xl border border-white/25 bg-black/55 px-2.5 py-1.5 text-center backdrop-blur-md">
            <span className="text-[10px] font-bold tracking-widest text-amber-300">{stub.month}</span>
            <span className="font-display text-lg font-bold leading-tight text-white">{stub.day}</span>
          </div>
        </div>

        {/* Availability pill */}
        <div className="absolute bottom-3 left-4">
          {started ? (
            <span className="rounded-full bg-slate-900/90 px-3 py-1 text-xs font-semibold text-slate-300">
              Already Started
            </span>
          ) : soldOut ? (
            <span className="rounded-full bg-rose-600/90 px-3 py-1 text-xs font-semibold text-white">
              Sold Out
            </span>
          ) : fastFilling ? (
            <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-950 shadow">
              Fast Filling • {event.seatsAvailable} left
            </span>
          ) : (
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200 backdrop-blur-md border border-emerald-400/30">
              {event.seatsAvailable} seats available
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-3">
          <h3 className="font-display line-clamp-2 text-xl font-bold text-white group-hover:text-amber-200 transition">
            {event.name}
          </h3>

          <div className="space-y-1.5 text-xs text-slate-300">
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-violet-400" />
              <span>{formatEventDate(event.dateTime)}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span>{formatEventTime(event.dateTime)}</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-slate-400">From</span>
            <span className="font-display text-xl font-bold text-white">
              {formatPrice(event.ticketPrice)}
            </span>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              isDisabled
                ? 'cursor-not-allowed border border-white/10 bg-white/5 text-slate-500'
                : 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 hover:bg-amber-300'
            }`}
          >
            <Ticket className="h-4 w-4" />
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
