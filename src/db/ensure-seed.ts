import { sql } from "drizzle-orm";
import { db } from "./index";
import { seed } from "./seed";

// Runs during the Vercel build: fills an empty database with the showcase data.
async function main() {
  const [row] = await db.execute<{ n: number }>(sql`select count(*)::int as n from users`);
  if ((row?.n ?? 0) > 0) {
    console.log(`Database already has ${row!.n} users, skipping seed.`);
    return;
  }
  await seed(db, { log: true });
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
