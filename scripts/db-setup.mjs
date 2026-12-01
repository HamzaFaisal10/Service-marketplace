// Vercel build step: create/update tables and seed an empty database.
// Skips cleanly when no database is connected yet, so the build still succeeds.
import { execSync } from "node:child_process";

if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
  console.warn("No DATABASE_URL yet: skipping database setup. Connect a Postgres database in Vercel Storage and redeploy.");
  process.exit(0);
}
execSync("npx drizzle-kit push --force", { stdio: "inherit" });
execSync("npx tsx src/db/ensure-seed.ts", { stdio: "inherit" });
