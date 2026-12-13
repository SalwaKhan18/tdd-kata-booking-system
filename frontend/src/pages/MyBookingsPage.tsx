import { useEffect, useState } from "react";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import { cancelBooking, getMyBookings } from "../services/bookings";
import { errorMessage } from "../services/http";
import type { Booking } from "../types";
import { formatCurrency, formatEventDate } from "../utils/format";

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancellingId, setCancellingId] = useState("");

  useEffect(() => {
    void getMyBookings()
      .then(setBookings)
      .catch((cause: unknown) => setError(errorMessage(cause, "Your bookings could not be loaded")))
      .finally(() => setLoading(false));
  }, []);

  const cancel = async (booking: Booking) => {
    setCancellingId(booking.id);
    setError("");
    setMessage("");
    try {
      const updated = await cancelBooking(booking.id);
      setBookings((current) => current.map((item) => item.id === updated.id ? updated : item));
      setMessage("Your booking was cancelled and the seats have been released.");
    } catch (cause) {
      setError(errorMessage(cause, "The booking could not be cancelled"));
    } finally {
      setCancellingId("");
    }
  };

  return (
    <main className="page-shell">
      <section className="page-heading">
        <div>
          <p className="eyebrow">YOUR PLANS</p>
          <h1>My bookings.</h1>
          <p className="page-heading__description">Everything you have coming up, all in one place.</p>
        </div>
      </section>
      {message && <p className="notice" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? (
        <p className="loading-state" role="status">Loading your bookings…</p>
      ) : bookings.length ? (
        <section className="booking-list" aria-label="Booking history">
          {bookings.map((booking) => {
            const cancellable = booking.status === "CONFIRMED" &&
              new Date(booking.event.dateTime).getTime() >
              Date.now(); // eslint-disable-line react-hooks/purity -- Cancellation eligibility depends on current time.

            return (
              <article className="booking-card" key={booking.id}>
                <div className="booking-card__body">
                  <div className="event-card__topline">
                    <span className="category-tag">{booking.event.category}</span>
                    <span className={`status-tag status-tag--${booking.status.toLowerCase()}`}>
                      {booking.status}
                    </span>
                  </div>
                  <h2>{booking.event.name}</h2>
                  <p>{booking.event.description}</p>
                  <div className="event-card__details">
                    <span><CalendarDays size={16} aria-hidden="true" />{formatEventDate(booking.event.dateTime)}</span>
                    <span><MapPin size={16} aria-hidden="true" />{booking.event.venue}</span>
                  </div>
                </div>
                <div className="booking-card__summary">
                  <span><Ticket size={16} aria-hidden="true" />{booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}</span>
                  <strong>{formatCurrency(booking.totalPrice)}</strong>
                  {cancellable && (
                    <button
                      className="button button--secondary"
                      disabled={cancellingId === booking.id}
                      onClick={() => void cancel(booking)}
                      type="button"
                    >
                      {cancellingId === booking.id ? "Cancelling…" : "Cancel booking"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="empty-state">
          <h2>No upcoming plans yet.</h2>
          <p>Find an event and it will show up here.</p>
        </section>
      )}
    </main>
  );
}
