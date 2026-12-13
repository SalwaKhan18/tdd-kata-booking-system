import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EventsPage } from "./EventsPage";

vi.mock("../services/events", () => ({
  bookEvent: vi.fn(),
  getUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

import * as eventService from "../services/events";

const event = {
  id: "event-1",
  eventCode: "LIVE-01",
  name: "Jazz by the River",
  description: "An evening of live music.",
  venue: "Riverside Hall",
  category: "Music",
  dateTime: new Date(Date.now() + 10 * 86_400_000).toISOString(),
  ticketPrice: 3_550,
  totalSeats: 40,
  availableSeats: 8,
};

const page = { events: [event], pagination: { page: 1, pageSize: 9, totalItems: 1, totalPages: 1 } };

describe("EventsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(page);
    vi.mocked(eventService.searchEvents).mockResolvedValue(page);
    vi.mocked(eventService.bookEvent).mockResolvedValue({
      booking: {
        id: "booking-1",
        userId: "user-1",
        eventId: event.id,
        tickets: 1,
        totalPrice: event.ticketPrice,
        bookedAt: new Date().toISOString(),
        status: "CONFIRMED",
        event,
      },
    });
  });

  it("loads upcoming events and submits combined search filters", async () => {
    const user = userEvent.setup();
    render(<EventsPage />);

    expect(await screen.findByRole("heading", { name: "Jazz by the River" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Search by name"), "Jazz");
    await user.selectOptions(screen.getByLabelText("Category"), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => expect(eventService.searchEvents).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Jazz", category: "Music", page: 1 }),
    ));
  });

  it("books selected tickets and updates the availability indicator", async () => {
    const user = userEvent.setup();
    render(<EventsPage />);
    await screen.findByRole("heading", { name: "Jazz by the River" });

    const quantity = screen.getByRole("spinbutton", { name: /tickets/i });
    await user.clear(quantity);
    await user.type(quantity, "2");
    await user.click(screen.getByRole("button", { name: /book tickets/i }));

    await waitFor(() => expect(eventService.bookEvent).toHaveBeenCalledWith("event-1", 2));
    expect(await screen.findByRole("status")).toHaveTextContent(/2 tickets booked/i);
    expect(screen.getByText("6 seats available")).toBeInTheDocument();
  });

  it("shows a clear error when the event service is unavailable", async () => {
    vi.mocked(eventService.getUpcomingEvents).mockRejectedValue(new Error("Service unavailable"));
    render(<EventsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
  });
});
