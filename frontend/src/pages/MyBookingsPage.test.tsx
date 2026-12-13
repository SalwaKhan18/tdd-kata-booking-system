import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MyBookingsPage } from "./MyBookingsPage";

vi.mock("../services/bookings", () => ({
  cancelBooking: vi.fn(),
  getMyBookings: vi.fn(),
}));

import * as bookingService from "../services/bookings";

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

const booking = {
  id: "booking-1",
  userId: "user-1",
  eventId: event.id,
  tickets: 2,
  totalPrice: 7_100,
  bookedAt: new Date().toISOString(),
  status: "CONFIRMED" as const,
  event,
};

describe("MyBookingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(bookingService.getMyBookings).mockResolvedValue([booking]);
    vi.mocked(bookingService.cancelBooking).mockResolvedValue({
      ...booking,
      status: "CANCELLED",
    });
  });

  it("shows booking history and cancels an eligible booking", async () => {
    const user = userEvent.setup();
    render(<MyBookingsPage />);

    expect(await screen.findByRole("heading", { name: "Jazz by the River" })).toBeInTheDocument();
    expect(screen.getByText("2 tickets")).toBeInTheDocument();
    expect(screen.getByText("$71.00")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel booking/i }));

    await waitFor(() => expect(bookingService.cancelBooking).toHaveBeenCalledWith("booking-1"));
    expect(await screen.findByText("CANCELLED")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it("does not offer cancellation after the event starts", async () => {
    vi.mocked(bookingService.getMyBookings).mockResolvedValue([{
      ...booking,
      event: { ...event, dateTime: new Date(Date.now() - 60_000).toISOString() },
    }]);
    render(<MyBookingsPage />);

    await screen.findByRole("heading", { name: "Jazz by the River" });
    expect(screen.queryByRole("button", { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});
