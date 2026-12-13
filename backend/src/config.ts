import { z } from "zod";

const configSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_TTL_SECONDS: z.coerce.number().int().positive().default(86_400),
  PORT: z.coerce.number().int().positive().default(3001),
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:5173"),
});

const parsedConfig = configSchema.safeParse(process.env);

if (!parsedConfig.success) {
  throw new Error(`Invalid environment configuration: ${parsedConfig.error.message}`);
}

export const config = {
  databaseUrl: parsedConfig.data.DATABASE_URL,
  jwtSecret: parsedConfig.data.JWT_SECRET,
  jwtTtlSeconds: parsedConfig.data.JWT_TTL_SECONDS,
  port: parsedConfig.data.PORT,
  frontendOrigin: parsedConfig.data.FRONTEND_ORIGIN,
};
