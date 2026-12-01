import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { jobs, jobInvites, quotes, payouts, users } = schema;

/** Open requests a provider was matched to and hasn't dismissed. */
export async function providerRequests(providerId: string) {
  const rows = await db
    .select({
      j: jobs,
      customer: users.name,
      hue: users.avatarHue,
      myQuote: sql<{ id: string; amount: number; status: string } | null>`(select json_build_object('id', q.id, 'amount', q.amount, 'status', q.status) from quotes q where q.job_id = ${jobs.id} and q.provider_id = ${providerId} order by q.created_at desc limit 1)`,
      quoteCount: sql<number>`(select count(*)::int from quotes q where q.job_id = ${jobs.id} and q.status = 'pending')`,
    })
    .from(jobInvites)
    .innerJoin(jobs, eq(jobs.id, jobInvites.jobId))
    .innerJoin(users, eq(users.id, jobs.customerId))
    .where(and(eq(jobInvites.providerId, providerId), eq(jobInvites.dismissed, false)))
    .orderBy(desc(jobs.createdAt));
  return rows;
}

export async function providerJobs(providerId: string) {
  return db
    .select({ j: jobs, customer: users.name, hue: users.avatarHue })
    .from(jobs)
    .innerJoin(users, eq(users.id, jobs.customerId))
    .where(eq(jobs.providerId, providerId))
    .orderBy(desc(jobs.scheduledAt));
}

export async function weeklyEarnings(providerId: string, weeks = 8) {
  const rows = await db.execute<{ wk: string; amount: number }>(sql`
    select to_char(date_trunc('week', created_at), 'YYYY-MM-DD') as wk, sum(amount)::int as amount
    from payouts where provider_id = ${providerId} and created_at > now() - make_interval(weeks => ${weeks})
    group by 1 order by 1`);
  const out: { week: string; amount: number }[] = [];
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(start.getTime() - i * 7 * 86400000).toISOString().slice(0, 10);
    out.push({ week: d, amount: rows.find((r) => r.wk === d)?.amount ?? 0 });
  }
  return out;
}

export async function payoutSummary(providerId: string) {
  const all = await db.select().from(payouts).where(eq(payouts.providerId, providerId)).orderBy(asc(payouts.scheduledFor));
  const scheduled = all.filter((p) => p.status === "scheduled");
  const next = scheduled[0]?.scheduledFor ?? null;
  const nextAmount = scheduled.filter((p) => next && p.scheduledFor.getTime() === next.getTime()).reduce((s, p) => s + p.amount, 0);
  const year = new Date().getFullYear();
  const paidYear = all.filter((p) => p.status === "paid" && p.paidAt && p.paidAt.getFullYear() === year);
  return { all, next, nextAmount, nextCount: scheduled.filter((p) => next && p.scheduledFor.getTime() === next.getTime()).length, paidYear: paidYear.reduce((s, p) => s + p.amount, 0), paidYearCount: paidYear.length };
}

export async function heldForProvider(providerId: string) {
  const [r] = await db.execute<{ held: number }>(sql`
    select coalesce(sum(p.amount - p.service_fee - p.platform_fee), 0)::int as held from payments p join jobs j on j.id = p.job_id
    where j.provider_id = ${providerId} and p.status = 'held'`);
  return r?.held ?? 0;
}

export { inArray };
