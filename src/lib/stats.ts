import { sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type * as schema from "@/db/schema";

type DB = PostgresJsDatabase<typeof schema>;

/** Rating, jobs completed and response time are always computed from real rows. */
export async function recomputeProviderStats(db: DB, providerId?: string) {
  const filter = providerId ? sql`and p.user_id = ${providerId}` : sql``;
  await db.execute(sql`
    update providers p set
      rating_avg = coalesce(r.avg, 0),
      rating_count = coalesce(r.cnt, 0),
      jobs_completed = coalesce(j.cnt, 0),
      response_mins = q.mins
    from providers p2
    left join (
      select provider_id, round(avg(rating)::numeric, 1)::float as avg, count(*)::int as cnt
      from reviews group by provider_id
    ) r on r.provider_id = p2.user_id
    left join (
      select provider_id, count(*)::int as cnt from jobs
      where status in ('completed','payout_released','reviewed') group by provider_id
    ) j on j.provider_id = p2.user_id
    left join (
      select qt.provider_id, round(avg(extract(epoch from (qt.created_at - jb.created_at)) / 60))::int as mins
      from quotes qt join jobs jb on jb.id = qt.job_id group by qt.provider_id
    ) q on q.provider_id = p2.user_id
    where p.user_id = p2.user_id ${filter}
  `);
}
