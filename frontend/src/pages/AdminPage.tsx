import { useEffect, useState, type FormEvent } from "react";
import { errorMessage } from "../services/http";
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  getUpcomingEvents,
  updateEvent,
} from "../services/events";
import type { Event } from "../types";
import { toMinorUnits } from "../utils/money";

interface EventForm {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  dateTime: string;
  price: string;
  totalSeats: string;
}

const initialForm: EventForm = {
  eventCode: "",
  name: "",
  description: "",
  venue: "",
  category: "Music",
  dateTime: "",
  price: "",
  totalSeats: "",
};

const toIsoDateTime = (dateTime: string) => new Date(dateTime).toISOString();

export function AdminPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [seatAmounts, setSeatAmounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void getUpcomingEvents({ page: 1, pageSize: 100, sort: "dateTime", order: "asc" })
      .then((result) => setEvents(result.events))
      .catch((cause: unknown) => setError(errorMessage(cause, "Event inventory could not be loaded")))
      .finally(() => setLoading(false));
  }, []);

  const updateForm = (key: keyof EventForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submitCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const ticketPrice = toMinorUnits(form.price);
      if (ticketPrice === undefined) throw new Error("Enter a ticket price");
      const created = await createEvent({
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: toIsoDateTime(form.dateTime),
        ticketPrice,
        totalSeats: Number(form.totalSeats),
      });
      setEvents((current) => [...current, created].sort(
        (left, right) => left.dateTime.localeCompare(right.dateTime),
      ));
      setForm(initialForm);
      setMessage("Event created and added to your inventory.");
    } catch (cause) {
      setError(errorMessage(cause, "The event could not be created"));
    } finally {
      setSubmitting(false);
    }
  };

  const saveName = async (event: Event) => {
    setError("");
    setMessage("");
    try {
      const updated = await updateEvent(event.id, { name: editName.trim() });
      setEvents((current) => current.map((item) => item.id === updated.id ? updated : item));
      setEditingId("");
      setMessage("Event details updated.");
    } catch (cause) {
      setError(errorMessage(cause, "The event could not be updated"));
    }
  };

  const addSeats = async (event: Event) => {
    const seats = Number(seatAmounts[event.id]);
    if (!Number.isInteger(seats) || seats <= 0) {
      setError("Enter a positive whole number of seats");
      return;
    }
    setError("");
    setMessage("");
    try {
      const updated = await addEventSeats(event.id, seats);
      setEvents((current) => current.map((item) => item.id === updated.id ? updated : item));
      setSeatAmounts((current) => ({ ...current, [event.id]: "" }));
      setMessage(`${seats} seats added to ${event.name}.`);
    } catch (cause) {
      setError(errorMessage(cause, "Seats could not be added"));
    }
  };

  const removeEvent = async (event: Event) => {
    setError("");
    setMessage("");
    try {
      await deleteEvent(event.id);
      setEvents((current) => current.filter((item) => item.id !== event.id));
      setMessage(`${event.name} was deleted.`);
    } catch (cause) {
      setError(errorMessage(cause, "The event could not be deleted"));
    }
  };

  return (
    <main className="page-shell">
      <section className="page-heading">
        <div>
          <p className="eyebrow">ORGANIZER TOOLS</p>
          <h1>Event dashboard.</h1>
          <p className="page-heading__description">Create events and keep an eye on every seat.</p>
        </div>
      </section>

      {message && <p className="notice" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      <section className="admin-create panel" aria-labelledby="create-event-heading">
        <div className="panel-heading">
          <p className="eyebrow">NEW EVENT</p>
          <h2 id="create-event-heading">Put something good on the calendar.</h2>
        </div>
        <form className="form-stack" onSubmit={(event) => void submitCreate(event)}>
          <div className="filter-grid">
            <label className="field">
              <span>Event code</span>
              <input onChange={(change) => updateForm("eventCode", change.currentTarget.value)} required value={form.eventCode} />
            </label>
            <label className="field">
              <span>Event name</span>
              <input onChange={(change) => updateForm("name", change.currentTarget.value)} required value={form.name} />
            </label>
            <label className="field">
              <span>Venue</span>
              <input onChange={(change) => updateForm("venue", change.currentTarget.value)} required value={form.venue} />
            </label>
            <label className="field">
              <span>Category</span>
              <select onChange={(change) => updateForm("category", change.currentTarget.value)} value={form.category}>
                <option>Music</option>
                <option>Arts</option>
                <option>Food</option>
                <option>Technology</option>
                <option>Community</option>
                <option>Wellness</option>
              </select>
            </label>
            <label className="field">
              <span>Date and time</span>
              <input
                onChange={(change) => updateForm("dateTime", change.currentTarget.value)}
                required
                type="datetime-local"
                value={form.dateTime}
              />
            </label>
            <label className="field">
              <span>Ticket price ($)</span>
              <input
                min="0"
                onChange={(change) => updateForm("price", change.currentTarget.value)}
                required
                step="0.01"
                type="number"
                value={form.price}
              />
            </label>
            <label className="field">
              <span>Total seats</span>
              <input
                min="1"
                onChange={(change) => updateForm("totalSeats", change.currentTarget.value)}
                required
                step="1"
                type="number"
                value={form.totalSeats}
              />
            </label>
          </div>
          <label className="field">
            <span>Description</span>
            <textarea
              onChange={(change) => updateForm("description", change.currentTarget.value)}
              required
              rows={3}
              value={form.description}
            />
          </label>
          <button className="button button--primary" disabled={submitting} type="submit">
            {submitting ? "Creating…" : "Create event"}
          </button>
        </form>
      </section>

      <section className="admin-inventory" aria-labelledby="inventory-heading">
        <div className="section-title">
          <div>
            <p className="eyebrow">YOUR LINEUP</p>
            <h2 id="inventory-heading">Event inventory</h2>
          </div>
          <span>{events.length} {events.length === 1 ? "event" : "events"}</span>
        </div>
        {loading ? (
          <p className="loading-state" role="status">Loading inventory…</p>
        ) : events.length ? (
          <div className="inventory-list">
            {events.map((event) => (
              <article className="inventory-card" key={event.id}>
                <div className="inventory-card__heading">
                  <div>
                    <span className="category-tag">{event.category}</span>
                    <h3>{event.name}</h3>
                    <p>{event.eventCode} · {event.venue}</p>
                  </div>
                  <strong>{event.availableSeats} available of {event.totalSeats}</strong>
                </div>
                {editingId === event.id ? (
                  <div className="inventory-card__actions">
                    <label className="field">
                      <span>Event name for {event.name}</span>
                      <input onChange={(change) => setEditName(change.currentTarget.value)} value={editName} />
                    </label>
                    <button className="button button--primary" onClick={() => void saveName(event)} type="button">
                      Save changes
                    </button>
                    <button className="button button--secondary" onClick={() => setEditingId("")} type="button">
                      Cancel edit
                    </button>
                  </div>
                ) : (
                  <div className="inventory-card__actions">
                    <label className="field">
                      <span>Seats to add for {event.name}</span>
                      <input
                        min="1"
                        onChange={(change) => {
                          const value = change.currentTarget.value;
                          setSeatAmounts((current) => ({ ...current, [event.id]: value }));
                        }}
                        type="number"
                        value={seatAmounts[event.id] ?? ""}
                      />
                    </label>
                    <button
                      className="button button--secondary"
                      onClick={() => {
                        setEditingId(event.id);
                        setEditName(event.name);
                      }}
                      type="button"
                    >
                      Edit {event.name}
                    </button>
                    <button className="button button--secondary" onClick={() => void addSeats(event)} type="button">
                      Add seats
                    </button>
                    <button
                      className="button button--danger"
                      onClick={() => void removeEvent(event)}
                      type="button"
                    >
                      Delete {event.name}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <section className="empty-state">
            <h2>No upcoming events in your inventory.</h2>
            <p>Create an event above to get started.</p>
          </section>
        )}
      </section>
    </main>
  );
}
