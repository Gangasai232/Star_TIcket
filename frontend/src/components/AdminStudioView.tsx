import { useState, type FormEvent } from 'react';
import { Edit3, Plus, PlusCircle, Trash2, X } from 'lucide-react';
import type { EventItem, EventPayload } from '../types';
import { formatEventDate, formatEventTime, formatPrice } from '../utils/format';

interface AdminStudioViewProps {
  events: EventItem[];
  includePast: boolean;
  onToggleIncludePast: (next: boolean) => void;
  onCreateEvent: (payload: EventPayload) => Promise<void>;
  onUpdateEvent: (id: string, payload: Partial<EventPayload>) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onAddSeats: (id: string, seats: number) => Promise<void>;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

const emptyForm = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '50',
  seatsAvailable: '100'
};

export function AdminStudioView({
  events,
  includePast,
  onToggleIncludePast,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats
}: AdminStudioViewProps) {
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [customSeats, setCustomSeats] = useState<Record<string, string>>({});

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreating(true);
    try {
      await onCreateEvent({
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable)
      });
      setForm(emptyForm);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create event');
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (evt: EventItem) => {
    setEditingEvent(evt);
    setEditForm({
      eventCode: evt.eventCode,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      dateTime: toLocalDateTimeInput(evt.dateTime),
      ticketPrice: String(evt.ticketPrice),
      seatsAvailable: String(evt.seatsAvailable)
    });
    setEditError(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setEditError(null);
    setSavingEdit(true);
    try {
      await onUpdateEvent(editingEvent.id, {
        eventCode: editForm.eventCode.trim(),
        name: editForm.name.trim(),
        venue: editForm.venue.trim(),
        category: editForm.category,
        dateTime: new Date(editForm.dateTime).toISOString(),
        ticketPrice: Number(editForm.ticketPrice),
        seatsAvailable: Number(editForm.seatsAvailable)
      });
      setEditingEvent(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update event');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCustomSeatsSubmit = async (eventId: string) => {
    const raw = customSeats[eventId] || '';
    const count = Number(raw);
    if (!Number.isInteger(count) || count < 1) return;
    await onAddSeats(eventId, count);
    setCustomSeats((prev) => ({ ...prev, [eventId]: '' }));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Create New Event Panel */}
      <section className="rounded-3xl border border-white/10 bg-[#121422]/90 p-6 lg:col-span-5 h-fit">
        <div className="flex items-center gap-2.5">
          <PlusCircle className="h-5 w-5 text-amber-400" />
          <h2 className="font-display text-xl font-bold text-white">Create New Event</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Publish a new live event with a unique event code and initial seat allocation.
        </p>

        {formError && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            {formError}
          </div>
        )}

        <form onSubmit={handleCreate} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="create-code" className="mb-1 block text-xs font-medium text-slate-300">
                Event Code
              </label>
              <input
                id="create-code"
                required
                value={form.eventCode}
                onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                placeholder="STR-CON-901"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="create-category" className="mb-1 block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                id="create-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-[#0d0f1a] px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="create-name" className="mb-1 block text-xs font-medium text-slate-300">
              Event Name
            </label>
            <input
              id="create-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Electric Sky Festival"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="create-venue" className="mb-1 block text-xs font-medium text-slate-300">
              Venue
            </label>
            <input
              id="create-venue"
              required
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="Starlight Arena"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="create-datetime" className="mb-1 block text-xs font-medium text-slate-300">
              Date &amp; Time
            </label>
            <input
              id="create-datetime"
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="create-price" className="mb-1 block text-xs font-medium text-slate-300">
                Ticket Price ($)
              </label>
              <input
                id="create-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={form.ticketPrice}
                onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="create-seats" className="mb-1 block text-xs font-medium text-slate-300">
                Initial Seats
              </label>
              <input
                id="create-seats"
                type="number"
                min={0}
                step={1}
                required
                value={form.seatsAvailable}
                onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300 disabled:opacity-50"
          >
            {creating ? 'Publishing...' : 'Publish Event'}
          </button>
        </form>
      </section>

      {/* Inventory & Management List */}
      <section className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Event Inventory</h2>
            <p className="text-xs text-slate-400">Update details, add seats, or remove events.</p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => onToggleIncludePast(e.target.checked)}
              className="accent-amber-400"
            />
            Include past events
          </label>
        </div>

        <div className="space-y-3">
          {events.map((evt) => (
            <div
              key={evt.id}
              className="rounded-2xl border border-white/10 bg-[#121422]/90 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
                      {evt.eventCode}
                    </span>
                    <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-violet-200">
                      {evt.category}
                    </span>
                  </div>
                  <h3 className="font-display mt-1.5 text-lg font-bold text-white">{evt.name}</h3>
                  <p className="text-xs text-slate-400">
                    {evt.venue} • {formatEventDate(evt.dateTime)} {formatEventTime(evt.dateTime)}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-display text-lg font-bold text-white">
                    {formatPrice(evt.ticketPrice)}
                  </p>
                  <p className="text-xs font-medium text-emerald-300">
                    {evt.seatsAvailable} seats left
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAddSeats(evt.id, 10)}
                    className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    +10 Seats
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddSeats(evt.id, 50)}
                    className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    +50 Seats
                  </button>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      placeholder="Custom"
                      value={customSeats[evt.id] || ''}
                      onChange={(e) =>
                        setCustomSeats((prev) => ({ ...prev, [evt.id]: e.target.value }))
                      }
                      className="w-20 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleCustomSeatsSubmit(evt.id)}
                      aria-label={`Add custom seats to ${evt.name}`}
                      className="rounded-lg border border-white/15 bg-white/10 p-1.5 text-white hover:bg-white/20"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(evt)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEvent(evt.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Edit Modal */}
      {editingEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit event"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121424] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="font-display text-lg font-bold text-white">Edit Event</h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div role="alert" className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Event Code</label>
                  <input
                    required
                    value={editForm.eventCode}
                    onChange={(e) => setEditForm({ ...editForm, eventCode: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Category</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#0d0f1a] px-3 py-2 text-sm text-white"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Event Name</label>
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Venue</label>
                <input
                  required
                  value={editForm.venue}
                  onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Date &amp; Time</label>
                <input
                  type="datetime-local"
                  required
                  value={editForm.dateTime}
                  onChange={(e) => setEditForm({ ...editForm, dateTime: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Price ($)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={editForm.ticketPrice}
                    onChange={(e) => setEditForm({ ...editForm, ticketPrice: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Seats</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    required
                    value={editForm.seatsAvailable}
                    onChange={(e) => setEditForm({ ...editForm, seatsAvailable: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
