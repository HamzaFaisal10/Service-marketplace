import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

const DONE = sql`('completed','payout_released','reviewed')`;

export async function kpis(days: number, city?: string) {
  const c = city ? sql`and j.city = ${city}` : sql``;
  const [now] = await db.execute<{ gmv: number; fees: number; completed: number; active: number }>(sql`
    select coalesce(sum(j.amount) filter (where j.status in ${DONE}), 0)::int as gmv,
      coalesce(sum(round(j.amount * j.commission_rate) + j.service_fee) filter (where j.status in ${DONE}), 0)::int as fees,
      count(*) filter (where j.status in ${DONE})::int as completed,
      (select count(*)::int from jobs x where x.status in ('accepted','paid','in_progress') ${city ? sql`and x.city = ${city}` : sql``}) as active
    from jobs j where j.completed_at > now() - make_interval(days => ${days}) ${c}`);
  const [prev] = await db.execute<{ gmv: number }>(sql`
    select coalesce(sum(j.amount), 0)::int as gmv from jobs j
    where j.status in ${DONE} and j.completed_at between now() - make_interval(days => ${days * 2}) and now() - make_interval(days => ${days}) ${c}`);
  return { ...now!, prevGmv: prev?.gmv ?? 0 };
}

export async function weeklyGmv(weeks: number, city?: string) {
  const c = city ? sql`and j.city = ${city}` : sql``;
  const rows = await db.execute<{ wk: string; gmv: number; fees: number }>(sql`
    select to_char(date_trunc('week', j.completed_at), 'YYYY-MM-DD') as wk, sum(j.amount)::int as gmv,
      sum(round(j.amount * j.commission_rate) + j.service_fee)::int as fees
    from jobs j where j.status in ${DONE} and j.completed_at > now() - make_interval(weeks => ${weeks}) ${c}
    group by 1 order by 1`);
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  return Array.from({ length: weeks }, (_, i) => {
    const d = new Date(start.getTime() - (weeks - 1 - i) * 7 * 86400000).toISOString().slice(0, 10);
    const r = rows.find((x) => x.wk === d);
    return { week: d, gmv: r?.gmv ?? 0, fees: r?.fees ?? 0 };
  });
}

export async function statusCounts(city?: string) {
  return db.execute<{ status: string; n: number }>(sql`select status, count(*)::int as n from jobs ${city ? sql`where city = ${city}` : sql``} group by status`);
}

export async function byCategory(days: number) {
  return db.execute<{ name: string; jobs: number; gmv: number; fees: number }>(sql`
    select c.name, count(*)::int as jobs, coalesce(sum(j.amount), 0)::int as gmv, coalesce(sum(round(j.amount * j.commission_rate) + j.service_fee), 0)::int as fees
    from jobs j join categories c on c.id = j.category_id
    where j.status in ${DONE} and j.completed_at > now() - make_interval(days => ${days})
    group by c.name order by gmv desc`);
}

export async function byCity(days: number) {
  return db.execute<{ city: string; jobs: number; gmv: number; pros: number }>(sql`
    select j.city, count(*)::int as jobs, coalesce(sum(j.amount), 0)::int as gmv,
      (select count(*)::int from providers p where p.city = j.city and p.verification_status = 'approved') as pros
    from jobs j where j.status in ${DONE} and j.completed_at > now() - make_interval(days => ${days})
    group by j.city order by gmv desc`);
}

export async function monthly(months: number) {
  return db.execute<{ month: string; jobs: number; gmv: number; fees: number }>(sql`
    select to_char(date_trunc('month', j.completed_at), 'YYYY-MM') as month, count(*)::int as jobs, coalesce(sum(j.amount), 0)::int as gmv,
      coalesce(sum(round(j.amount * j.commission_rate) + j.service_fee), 0)::int as fees
    from jobs j where j.status in ${DONE} and j.completed_at > date_trunc('month', now()) - make_interval(months => ${months - 1})
    group by 1 order by 1`);
}
