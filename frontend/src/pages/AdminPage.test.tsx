import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminPage } from "./AdminPage";

vi.mock("../services/events", () => ({
  addEventSeats: vi.fn(),
  createEvent: vi.fn(),
  deleteEvent: vi.fn(),
  getUpcomingEvents: vi.fn(),
  updateEvent: vi.fn(),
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

const page = { events: [event], pagination: { page: 1, pageSize: 50, totalItems: 1, totalPages: 1 } };

describe("AdminPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventService.getUpcomingEvents).mockResolvedValue(page);
    vi.mocked(eventService.createEvent).mockResolvedValue({ ...event, id: "new-event" });
    vi.mocked(eventService.updateEvent).mockResolvedValue({ ...event, name: "Updated Jazz" });
    vi.mocked(eventService.addEventSeats).mockResolvedValue({
      ...event,
      totalSeats: 45,
      availableSeats: 13,
    });
    vi.mocked(eventService.deleteEvent).mockResolvedValue(undefined);
  });

  it("creates an event using integer minor units", async () => {
    const user = userEvent.setup();
    render(<AdminPage />);

    await user.type(screen.getByLabelText("Event code"), "NEW-01");
    await user.type(screen.getByLabelText("Event name"), "Community Night");
    await user.type(screen.getByLabelText("Description"), "Meet your neighbors.");
    await user.type(screen.getByLabelText("Venue"), "Town Hall");
    await user.selectOptions(screen.getByLabelText("Category"), "Community");
    await user.type(screen.getByLabelText("Date and time"), "2027-01-15T19:00");
    await user.type(screen.getByLabelText("Ticket price ($)"), "35.50");
    await user.type(screen.getByLabelText("Total seats"), "40");
    await user.click(screen.getByRole("button", { name: /create event/i }));

    await waitFor(() => expect(eventService.createEvent).toHaveBeenCalledWith(
      expect.objectContaining({ eventCode: "NEW-01", ticketPrice: 3_550, totalSeats: 40 }),
    ));
  });

  it("updates event details and adds available seats", async () => {
    const user = userEvent.setup();
    render(<AdminPage />);
    await screen.findByRole("heading", { name: "Jazz by the River" });

    await user.click(screen.getByRole("button", { name: /edit jazz by the river/i }));
    const name = screen.getByLabelText("Event name for Jazz by the River");
    fireEvent.change(name, { target: { value: "Updated Jazz" } });
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => expect(eventService.updateEvent).toHaveBeenCalledWith(
      "event-1",
      expect.objectContaining({ name: "Updated Jazz" }),
    ));
    const seats = screen.getByLabelText("Seats to add for Updated Jazz");
    fireEvent.change(seats, { target: { value: "5" } });
    expect(seats).toHaveValue(5);
    await user.click(screen.getByRole("button", { name: /add seats/i }));

    await waitFor(() => expect(eventService.addEventSeats).toHaveBeenCalledWith("event-1", 5));
    expect(await screen.findByText("13 available of 45")).toBeInTheDocument();
  });

  it("deletes an event from the inventory", async () => {
    const user = userEvent.setup();
    render(<AdminPage />);
    await screen.findByRole("heading", { name: "Jazz by the River" });

    await user.click(screen.getByRole("button", { name: /delete jazz by the river/i }));

    await waitFor(() => expect(eventService.deleteEvent).toHaveBeenCalledWith("event-1"));
    expect(screen.getByText(/no upcoming events/i)).toBeInTheDocument();
  });
});
