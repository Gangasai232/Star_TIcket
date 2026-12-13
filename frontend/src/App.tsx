import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Filter, MapPin, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { apiClient, ApiError } from './api/client';
import { AuthScreen } from './components/AuthScreen';
import { BookingModal } from './components/BookingModal';
import { EventCard } from './components/EventCard';
import { MyBookingsView } from './components/MyBookingsView';
import { AdminStudioView } from './components/AdminStudioView';
import { Navbar, type ActiveTab } from './components/Navbar';
import type { BookingItem, EventItem, EventPayload, User } from './types';
import { formatEventDate, formatPrice, isPastDate } from './utils/format';

const TOKEN_KEY = 'star_ticket_token';
const USER_KEY = 'star_ticket_user';

const CATEGORY_PILLS = [
  { id: '', label: 'All Events' },
  { id: 'concert', label: 'Concerts' },
  { id: 'conference', label: 'Conferences' },
  { id: 'sports', label: 'Sports' },
  { id: 'theatre', label: 'Theatre' }
];

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Search & Filter states
  const [searchName, setSearchName] = useState('');
  const [searchVenue, setSearchVenue] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [includePastAdmin, setIncludePastAdmin] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setBookings([]);
    setActiveTab('events');
  }, []);

  const fetchEvents = useCallback(
    async (authToken: string, withPast = false) => {
      setLoadingEvents(true);
      try {
        const res = await apiClient.getEvents(authToken, withPast);
        setEvents(res.events);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleLogout();
        } else {
          showToast('error', err instanceof Error ? err.message : 'Failed to load events');
        }
      } finally {
        setLoadingEvents(false);
      }
    },
    [handleLogout, showToast]
  );

  const fetchBookings = useCallback(
    async (authToken: string) => {
      setLoadingBookings(true);
      try {
        const res = await apiClient.getMyBookings(authToken);
        setBookings(res.bookings);
      } catch (err) {
        showToast('error', err instanceof Error ? err.message : 'Failed to load bookings');
      } finally {
        setLoadingBookings(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (token) {
      fetchEvents(token, activeTab === 'admin' && includePastAdmin);
    }
  }, [token, activeTab, includePastAdmin, fetchEvents]);

  useEffect(() => {
    if (token && activeTab === 'bookings') {
      fetchBookings(token);
    }
  }, [token, activeTab, fetchBookings]);

  const handleAuthenticated = (newToken: string, newUser: User) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const runSearch = async (overrides?: { category?: string }) => {
    if (!token) return;
    const categoryVal = overrides?.category !== undefined ? overrides.category : searchCategory;
    const hasFilter =
      searchName.trim() ||
      searchVenue.trim() ||
      categoryVal ||
      startDate ||
      endDate ||
      minPrice ||
      maxPrice;

    setLoadingEvents(true);
    try {
      const res = hasFilter
        ? await apiClient.searchEvents(token, {
            name: searchName.trim() || undefined,
            venue: searchVenue.trim() || undefined,
            category: categoryVal || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            minPrice: minPrice || undefined,
            maxPrice: maxPrice || undefined
          })
        : await apiClient.getEvents(token, false);
      setEvents(res.events);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch();
  };

  const handleCategorySelect = (categoryId: string) => {
    setSearchCategory(categoryId);
    runSearch({ category: categoryId });
  };

  const handleResetFilters = () => {
    setSearchName('');
    setSearchVenue('');
    setSearchCategory('');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    if (token) fetchEvents(token, false);
  };

  const handleBookConfirm = async (eventId: string, tickets: number) => {
    if (!token) return;
    const res = await apiClient.bookTickets(token, eventId, tickets);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    setBookingEvent(null);
    showToast(
      'success',
      `Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${res.event.name}!`
    );
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!token) return;
    try {
      const res = await apiClient.cancelBooking(token, bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: res.booking.status } : b))
      );
      showToast('success', 'Booking cancelled and seats returned to inventory.');
      fetchEvents(token, false);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to cancel booking');
    }
  };

  const handleCreateEvent = async (payload: EventPayload) => {
    if (!token) return;
    const res = await apiClient.createEvent(token, payload);
    setEvents((prev) => [...prev, res.event]);
    showToast('success', `Published "${res.event.name}"`);
  };

  const handleUpdateEvent = async (id: string, payload: Partial<EventPayload>) => {
    if (!token) return;
    const res = await apiClient.updateEvent(token, id, payload);
    setEvents((prev) => prev.map((e) => (e.id === id ? res.event : e)));
    showToast('success', `Updated "${res.event.name}"`);
  };

  const handleDeleteEvent = async (id: string) => {
    if (!token) return;
    await apiClient.deleteEvent(token, id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
    showToast('success', 'Event deleted.');
  };

  const handleAddSeats = async (id: string, seats: number) => {
    if (!token) return;
    try {
      const res = await apiClient.addSeats(token, id, seats);
      setEvents((prev) => prev.map((e) => (e.id === id ? res.event : e)));
      showToast('success', `Added ${seats} seats to "${res.event.name}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  const featuredEvent = useMemo(
    () => events.find((e) => e.seatsAvailable > 0 && !isPastDate(e.dateTime)) || null,
    [events]
  );

  if (!token || !user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen pb-16">
      <Navbar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={handleLogout}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-xl ${
              toast.type === 'success'
                ? 'border-emerald-400/40 bg-emerald-950/90 text-emerald-100'
                : 'border-rose-400/40 bg-rose-950/90 text-rose-100'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {activeTab === 'events' && (
          <div className="space-y-8">
            {/* Featured Spotlight Banner */}
            {featuredEvent && (
              <section className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#1b1636] via-[#15182d] to-[#231524] p-6 shadow-2xl sm:p-8">
                <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />
                <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Spotlight Event • {featuredEvent.eventCode}
                    </span>
                    <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                      {featuredEvent.name}
                    </h1>
                    <div className="flex flex-wrap gap-4 text-sm text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-amber-400" />
                        {featuredEvent.venue}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-violet-400" />
                        {formatEventDate(featuredEvent.dateTime)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 self-start lg:self-center">
                    <div className="text-left lg:text-right">
                      <span className="block text-xs uppercase tracking-wider text-slate-400">
                        Tickets from
                      </span>
                      <span className="font-display text-3xl font-bold text-white">
                        {formatPrice(featuredEvent.ticketPrice)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookingEvent(featuredEvent)}
                      className="rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/25 transition hover:bg-amber-300"
                    >
                      Get Tickets
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Search & Filter Controls */}
            <section className="space-y-4 rounded-3xl border border-white/10 bg-[#111320]/85 p-5 backdrop-blur-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {CATEGORY_PILLS.map((pill) => (
                    <button
                      key={pill.id || 'all'}
                      type="button"
                      onClick={() => handleCategorySelect(pill.id)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                        searchCategory === pill.id
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {showAdvancedFilters ? 'Hide Filters' : 'Price & Date Filters'}
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="space-y-3">
                <div className="grid gap-3 md:grid-cols-12">
                  <div className="relative md:col-span-5">
                    <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      aria-label="Search by event name"
                      value={searchName}
                      onChange={(e) => setSearchName(e.target.value)}
                      placeholder="Search events by name..."
                      className="w-full rounded-xl border border-white/15 bg-black/40 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div className="relative md:col-span-4">
                    <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      aria-label="Filter by venue"
                      value={searchVenue}
                      onChange={(e) => setSearchVenue(e.target.value)}
                      placeholder="Filter by venue or city..."
                      className="w-full rounded-xl border border-white/15 bg-black/40 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2 md:col-span-3">
                    <button
                      type="submit"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
                    >
                      <Filter className="h-4 w-4" />
                      Search
                    </button>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      aria-label="Reset filters"
                      className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-slate-300 hover:bg-white/10"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {showAdvancedFilters && (
                  <div className="grid gap-3 border-t border-white/10 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-400">
                        From Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-400">
                        To Date
                      </label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-400">
                        Min Price ($)
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="0"
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] uppercase tracking-wider text-slate-400">
                        Max Price ($)
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder="500"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>
                )}
              </form>
            </section>

            {/* Events Grid */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-white">Upcoming Events</h2>
                <span className="text-xs text-slate-400">{events.length} events found</span>
              </div>

              {loadingEvents ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-80 animate-pulse rounded-2xl border border-white/10 bg-white/5"
                    />
                  ))}
                </div>
              ) : events.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 bg-[#111320]/60 px-6 py-16 text-center">
                  <p className="font-display text-xl font-bold text-white">No matching events</p>
                  <p className="mt-1 text-sm text-slate-400">
                    Try adjusting your search filters or resetting to view all upcoming events.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {events.map((evt) => (
                    <EventCard key={evt.id} event={evt} onBook={setBookingEvent} />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'bookings' && (
          <section className="space-y-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-white">My Bookings</h1>
              <p className="mt-1 text-sm text-slate-400">
                View your digital ticket passes and manage cancellations before event start time.
              </p>
            </div>
            <MyBookingsView
              bookings={bookings}
              loading={loadingBookings}
              onCancelBooking={handleCancelBooking}
              onExploreClick={() => setActiveTab('events')}
            />
          </section>
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <section className="space-y-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-white">Admin Studio</h1>
              <p className="mt-1 text-sm text-slate-400">
                Create, update, or remove events and expand available seating capacity.
              </p>
            </div>
            <AdminStudioView
              events={events}
              includePast={includePastAdmin}
              onToggleIncludePast={setIncludePastAdmin}
              onCreateEvent={handleCreateEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          </section>
        )}
      </main>

      {bookingEvent && (
        <BookingModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}
