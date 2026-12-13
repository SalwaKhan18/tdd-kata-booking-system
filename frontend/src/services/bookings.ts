import { http } from "./http";
import type { Booking } from "../types";

export const getMyBookings = async (): Promise<Booking[]> =>
  (await http.get<{ bookings: Booking[] }>("/bookings/me")).data.bookings;

export const cancelBooking = async (id: string): Promise<Booking> =>
  (await http.post<{ booking: Booking }>(`/bookings/${encodeURIComponent(id)}/cancel`)).data.booking;
