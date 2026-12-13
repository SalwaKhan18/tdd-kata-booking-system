import { useState } from "react";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import type { Event } from "../types";
import { formatCurrency, formatEventDate } from "../utils/format";

interface EventCardProps {
  event: Event;
  onBook: (eventId: string, tickets: number) => Promise<void>;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const [quantity, setQuantity] = useState("1");
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  // eslint-disable-next-line react-hooks/purity -- Booking eligibility depends on the current time.
  const started = new Date(event.dateTime).getTime() <= Date.now();
  const soldOut = event.availableSeats === 0;
  const tickets = Number(quantity);
  const invalidQuantity = !Number.isInteger(tickets) || tickets < 1 || tickets > event.availableSeats;

  const submitBooking = async () => {
    setBooking(true);
    setError("");
    try {
      await onBook(event.id, tickets);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Booking could not be completed");
    } finally {
      setBooking(false);
    }
  };

  return (
    <article className="event-card">
      <div className="event-card__topline">
        <span className="category-tag">{event.category}</span>
        <span className={soldOut ? "availability availability--empty" : "availability"}>
          {soldOut ? "Sold out" : `${event.availableSeats} seats available`}
        </span>
      </div>
      <h2>{event.name}</h2>
      <p className="event-card__description">{event.description}</p>
      <div className="event-card__details">
        <span><CalendarDays size={16} aria-hidden="true" />{formatEventDate(event.dateTime)}</span>
        <span><MapPin size={16} aria-hidden="true" />{event.venue}</span>
      </div>
      <div className="event-card__price">
        <span>{formatCurrency(event.ticketPrice)} per ticket</span>
        <span className="muted">{event.totalSeats} total seats</span>
      </div>
      <label className="field-label" htmlFor={`tickets-${event.id}`}>Tickets</label>
      <input
        id={`tickets-${event.id}`}
        className="quantity-input"
        type="number"
        min={1}
        max={event.availableSeats}
        value={quantity}
        onChange={(change) => setQuantity(change.currentTarget.value)}
        disabled={soldOut || started}
      />
      <div className="event-card__total">
        <span>Total</span>
        <strong>{formatCurrency(event.ticketPrice * (Number.isFinite(tickets) ? tickets : 0))}</strong>
      </div>
      <button
        className="button button--primary event-card__book"
        type="button"
        onClick={() => void submitBooking()}
        disabled={soldOut || started || invalidQuantity || booking}
      >
        <Ticket size={17} aria-hidden="true" />
        {soldOut ? "Sold out" : started ? "Event started" : booking ? "Booking…" : "Book tickets"}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </article>
  );
}
