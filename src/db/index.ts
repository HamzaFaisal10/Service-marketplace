import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

if (!url && process.env.NODE_ENV !== "test") {
  console.warn("DATABASE_URL is not set. Copy .env.example to .env.local and add your Postgres connection string.");
}

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

const client =
  globalForDb.pg ??
  postgres(url ?? "postgres://localhost:5432/handly", {
    max: process.env.VERCEL ? 1 : 5,
    prepare: false,
    idle_timeout: 20,
    ssl: !url || /localhost|127\.0\.0\.1/.test(url) ? false : "require",
  });

if (process.env.NODE_ENV !== "production") globalForDb.pg = client;

export const db = drizzle(client, { schema });
export { schema };
