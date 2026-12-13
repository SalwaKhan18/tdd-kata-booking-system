import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { AuthProvider } from "./auth/AuthContext";

vi.mock("./services/events", () => ({
  addEventSeats: vi.fn(),
  bookEvent: vi.fn(),
  createEvent: vi.fn(),
  deleteEvent: vi.fn(),
  getUpcomingEvents: vi.fn().mockResolvedValue({
    events: [{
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
    }],
    pagination: { page: 1, pageSize: 9, totalItems: 1, totalPages: 1 },
  }),
  searchEvents: vi.fn(),
  updateEvent: vi.fn(),
}));

vi.mock("./services/bookings", () => ({
  cancelBooking: vi.fn(),
  getMyBookings: vi.fn().mockResolvedValue([]),
}));

const session = (role: "USER" | "ADMIN") => ({
  token: "test-token",
  user: {
    id: `${role.toLowerCase()}-1`,
    name: "Alex Morgan",
    email: "alex@example.com",
    role,
  },
});

const renderAt = (path: string) => render(
  <MemoryRouter
    initialEntries={[path]}
  >
    <AuthProvider><App /></AuthProvider>
  </MemoryRouter>,
);

describe("application navigation and access", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("redirects signed-out visitors to authentication", async () => {
    renderAt("/bookings");

    expect(await screen.findByRole("heading", { name: /your next great night out/i }))
      .toBeInTheDocument();
  });

  it("shows account navigation without admin tools for regular users", async () => {
    sessionStorage.setItem("gather.session", JSON.stringify(session("USER")));
    renderAt("/events");

    expect(await screen.findByRole("heading", { name: "Jazz by the River" })).toBeInTheDocument();
    expect(screen.getByText("Alex Morgan")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /admin dashboard/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /create event/i })).not.toBeInTheDocument();
  });

  it("shows the admin dashboard only to administrators and logs users out", async () => {
    sessionStorage.setItem("gather.session", JSON.stringify(session("ADMIN")));
    const user = userEvent.setup();
    renderAt("/admin");

    expect(await screen.findByRole("heading", { name: "Event dashboard." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /admin dashboard/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /log out/i }));
    expect(await screen.findByRole("heading", { name: /your next great night out/i }))
      .toBeInTheDocument();
    expect(sessionStorage.getItem("gather.session")).toBeNull();
  });
});
