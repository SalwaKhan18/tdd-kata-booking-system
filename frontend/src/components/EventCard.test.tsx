import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EventCard } from "./EventCard";

const event = {
  id: "event-1",
  eventCode: "LIVE-01",
  name: "Summer Sounds",
  description: "An evening of live music.",
  venue: "Riverside Hall",
  category: "Music",
  dateTime: new Date(Date.now() + 10 * 86_400_000).toISOString(),
  ticketPrice: 3_550,
  totalSeats: 40,
  availableSeats: 8,
};

describe("EventCard", () => {
  it("shows a live ticket total and books the selected quantity", async () => {
    const user = userEvent.setup();
    const onBook = vi.fn().mockResolvedValue(undefined);
    render(<EventCard event={event} onBook={onBook} />);

    expect(screen.getByText("$35.50")).toBeInTheDocument();
    expect(screen.getByText("8 seats available")).toBeInTheDocument();
    const quantity = screen.getByRole("spinbutton", { name: /tickets/i });
    await user.clear(quantity);
    await user.type(quantity, "3");

    expect(screen.getByText("$106.50")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /book tickets/i }));

    await waitFor(() => expect(onBook).toHaveBeenCalledWith("event-1", 3));
  });

  it("disables booking for sold-out and already-started events", () => {
    const onBook = vi.fn();
    const { rerender } = render(
      <EventCard event={{ ...event, availableSeats: 0 }} onBook={onBook} />,
    );

    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
    rerender(
      <EventCard
        event={{ ...event, dateTime: new Date(Date.now() - 60_000).toISOString() }}
        onBook={onBook}
      />,
    );

    expect(screen.getByRole("button", { name: /event started/i })).toBeDisabled();
  });
});
