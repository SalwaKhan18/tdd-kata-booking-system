import { z } from "zod";

export const bookTicketsSchema = z.object({
  tickets: z.number().int().positive().max(1_000_000),
}).strict();
