import { useEffect, useState, type FormEvent } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { EventCard } from "../components/EventCard";
import { errorMessage } from "../services/http";
import {
  bookEvent,
  getUpcomingEvents,
  searchEvents,
  type EventFilters,
} from "../services/events";
import type { Event, PageResult } from "../types";

interface FilterForm {
  name: string;
  venue: string;
  category: string;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

const emptyFilters: FilterForm = {
  name: "",
  venue: "",
  category: "",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};

const pageSize = 9;

const toMinorUnits = (value: string): number | undefined => {
  if (!value.trim()) return undefined;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) throw new Error("Enter prices with up to two decimal places");
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
};

const toIsoStart = (value: string): string | undefined =>
  value ? new Date(`${value}T00:00:00.000Z`).toISOString() : undefined;

const toIsoEnd = (value: string): string | undefined =>
  value ? new Date(`${value}T23:59:59.999Z`).toISOString() : undefined;

export function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [pagination, setPagination] = useState<PageResult<Event>["pagination"]>({
    page: 1,
    pageSize,
    totalItems: 0,
    totalPages: 0,
  });
  const [filters, setFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadEvents = async (form: FilterForm, page: number) => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const params: EventFilters = {
        page,
        pageSize,
        sort: "dateTime",
        order: "asc",
        ...(form.name.trim() ? { name: form.name.trim() } : {}),
        ...(form.venue.trim() ? { venue: form.venue.trim() } : {}),
        ...(form.category ? { category: form.category } : {}),
        ...(form.from ? { from: toIsoStart(form.from) } : {}),
        ...(form.to ? { to: toIsoEnd(form.to) } : {}),
        ...(form.minPrice ? { minPrice: toMinorUnits(form.minPrice) } : {}),
        ...(form.maxPrice ? { maxPrice: toMinorUnits(form.maxPrice) } : {}),
      };
      const hasFilters = Object.keys(params).some(
        (key) => !["page", "pageSize", "sort", "order"].includes(key),
      );
      const result = hasFilters
        ? await searchEvents(params)
        : await getUpcomingEvents({ page, pageSize, sort: "dateTime", order: "asc" });
      setEvents(result.events);
      setPagination(result.pagination);
    } catch (cause) {
      setError(errorMessage(cause, "Events could not be loaded"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEvents(emptyFilters, 1);
  }, []);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void loadEvents(filters, 1);
  };

  const book = async (eventId: string, tickets: number) => {
    await bookEvent(eventId, tickets);
    setEvents((current) => current.map((event) =>
      event.id === eventId
        ? { ...event, availableSeats: event.availableSeats - tickets }
        : event,
    ));
    setMessage(`${tickets} ${tickets === 1 ? "ticket" : "tickets"} booked.`);
  };

  const updateFilter = (key: keyof FilterForm, value: string) =>
    setFilters((current) => ({ ...current, [key]: value }));

  return (
    <main className="page-shell">
      <section className="page-heading">
        <div>
          <p className="eyebrow">FIND YOUR NEXT MOMENT</p>
          <h1>Events worth showing up for.</h1>
          <p className="page-heading__description">
            Good music, new ideas, familiar faces. Your next story starts here.
          </p>
        </div>
        <span className="event-count">{pagination.totalItems} upcoming events</span>
      </section>

      <form className="filter-panel" onSubmit={applyFilters}>
        <div className="filter-panel__heading">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <h2>Find your kind of event</h2>
        </div>
        <div className="filter-grid">
          <label className="field">
            <span>Search by name</span>
            <input
              onChange={(change) => updateFilter("name", change.currentTarget.value)}
              placeholder="Try jazz, design, food…"
              value={filters.name}
            />
          </label>
          <label className="field">
            <span>Venue</span>
            <input
              onChange={(change) => updateFilter("venue", change.currentTarget.value)}
              placeholder="Neighborhood or venue"
              value={filters.venue}
            />
          </label>
          <label className="field">
            <span>Category</span>
            <select
              onChange={(change) => updateFilter("category", change.currentTarget.value)}
              value={filters.category}
            >
              <option value="">All categories</option>
              <option>Music</option>
              <option>Arts</option>
              <option>Food</option>
              <option>Technology</option>
              <option>Community</option>
              <option>Wellness</option>
            </select>
          </label>
          <label className="field">
            <span>From</span>
            <input
              onChange={(change) => updateFilter("from", change.currentTarget.value)}
              type="date"
              value={filters.from}
            />
          </label>
          <label className="field">
            <span>To</span>
            <input
              onChange={(change) => updateFilter("to", change.currentTarget.value)}
              type="date"
              value={filters.to}
            />
          </label>
          <label className="field">
            <span>Minimum price ($)</span>
            <input
              min="0"
              onChange={(change) => updateFilter("minPrice", change.currentTarget.value)}
              placeholder="0.00"
              step="0.01"
              type="number"
              value={filters.minPrice}
            />
          </label>
          <label className="field">
            <span>Maximum price ($)</span>
            <input
              min="0"
              onChange={(change) => updateFilter("maxPrice", change.currentTarget.value)}
              placeholder="Any"
              step="0.01"
              type="number"
              value={filters.maxPrice}
            />
          </label>
        </div>
        <button className="button button--primary" type="submit">
          <Search size={17} aria-hidden="true" />
          Apply filters
        </button>
      </form>

      {message && <p className="notice" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? (
        <p className="loading-state" role="status">Finding the good stuff…</p>
      ) : events.length ? (
        <section className="event-grid" aria-label="Upcoming events">
          {events.map((event) => <EventCard key={event.id} event={event} onBook={book} />)}
        </section>
      ) : (
        <section className="empty-state">
          <h2>No events found just yet.</h2>
          <p>Try changing a filter, or check back soon for something new.</p>
        </section>
      )}

      {pagination.totalPages > 1 && (
        <nav className="pagination" aria-label="Event pages">
          <button
            className="button button--secondary"
            disabled={pagination.page <= 1 || loading}
            onClick={() => void loadEvents(filters, pagination.page - 1)}
            type="button"
          >
            Previous
          </button>
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <button
            className="button button--secondary"
            disabled={pagination.page >= pagination.totalPages || loading}
            onClick={() => void loadEvents(filters, pagination.page + 1)}
            type="button"
          >
            Next
          </button>
        </nav>
      )}
    </main>
  );
}
