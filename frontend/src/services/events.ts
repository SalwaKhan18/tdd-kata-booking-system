import { http } from "./http";
import type { Event, PageResult } from "../types";

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
  page: number;
  pageSize: number;
  sort: "dateTime" | "name" | "ticketPrice";
  order: "asc" | "desc";
}

export const getUpcomingEvents = async (
  params: Pick<EventFilters, "page" | "pageSize" | "sort" | "order">,
): Promise<PageResult<Event>> =>
  (await http.get<PageResult<Event>>("/events", { params })).data;

export const searchEvents = async (params: EventFilters): Promise<PageResult<Event>> =>
  (await http.get<PageResult<Event>>("/events/search", { params })).data;

export const bookEvent = async (eventId: string, tickets: number) =>
  (await http.post(`/events/${encodeURIComponent(eventId)}/book`, { tickets })).data;

export const createEvent = async (data: Omit<Event, "id" | "availableSeats">) =>
  (await http.post<{ event: Event }>("/events", data)).data.event;

export const updateEvent = async (id: string, data: Partial<Event>) =>
  (await http.put<{ event: Event }>(`/events/${encodeURIComponent(id)}`, data)).data.event;

export const deleteEvent = async (id: string): Promise<void> => {
  await http.delete(`/events/${encodeURIComponent(id)}`);
};

export const addEventSeats = async (id: string, seats: number): Promise<Event> =>
  (await http.post<{ event: Event }>(`/events/${encodeURIComponent(id)}/add-seats`, { seats })).data.event;
