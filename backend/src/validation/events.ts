import { z } from "zod";

const eventCode = z.string()
  .trim()
  .min(2)
  .max(32)
  .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/)
  .transform((value) => value.toUpperCase());

const dateTime = z.string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const createEventSchema = z.object({
  eventCode,
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(1).max(2_000),
  venue: z.string().trim().min(2).max(150),
  category: z.string().trim().min(2).max(80),
  dateTime,
  ticketPrice: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  totalSeats: z.number().int().positive().max(1_000_000),
}).strict();

export const updateEventSchema = createEventSchema.partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one event field to update");

const paginationFields = {
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(12),
  sort: z.enum(["dateTime", "name", "ticketPrice"]).default("dateTime"),
  order: z.enum(["asc", "desc"]).default("asc"),
};

const dateFilters = {
  from: z.string().datetime({ offset: true }).transform((value) => new Date(value)).optional(),
  to: z.string().datetime({ offset: true }).transform((value) => new Date(value)).optional(),
};

export const eventListQuerySchema = z.object(paginationFields).strict();

export const eventSearchQuerySchema = z.object({
  ...paginationFields,
  ...dateFilters,
  name: z.string().trim().min(1).max(120).optional(),
  venue: z.string().trim().min(1).max(150).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
}).strict().refine(
  (query) => !query.from || !query.to || query.from <= query.to,
  { message: "The start date must be before the end date", path: ["from"] },
).refine(
  (query) => query.minPrice === undefined || query.maxPrice === undefined || query.minPrice <= query.maxPrice,
  { message: "Minimum price cannot exceed maximum price", path: ["minPrice"] },
);

export const addSeatsSchema = z.object({
  seats: z.number().int().positive().max(1_000_000),
}).strict();
