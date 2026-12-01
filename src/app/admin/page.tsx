import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { kpis, statusCounts, weeklyGmv } from "@/lib/admin-queries";
import { LineChart } from "@/components/line-chart";
import { PageTitle, Stat, StatusPill, cx } from "@/components/ui";
import { STATUS, fmtDate, gbp, gbp2, jobRef } from "@/lib/format";
import type { JobStatus } from "@/db/schema";

export const metadata: Metadata = { title: "Admin overview" };

const CITIES = ["Leeds", "Manchester", "Birmingham"];
const BAR: Partial<Record<JobStatus, string>> = { requested: "#8AA39A", quoted: "#2563EB", accepted: "#60A5FA", paid: "#0B6E4F", in_progress: "#D97706", completed: "#16A34A", payout_released: "#16A34A", reviewed: "#15803D", disputed: "#DC2626", cancelled: "#8AA39A", refunded: "#8AA39A", declined: "#8AA39A" };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ days?: string; city?: string }> }) {
  const q = await searchParams;
  const days = [7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 30;
  const city = CITIES.includes(q.city ?? "") ? q.city : undefined;
  const [k, weeks, counts] = await Promise.all([kpis(days, city), weeklyGmv(Math.max(8, Math.round(days / 7)), city), statusCounts(city)]);
  const [pend] = await db.select({ n: sql<number>`count(*)::int`, oldest: sql<Date | null>`min(${schema.providers.submittedAt})` }).from(schema.providers).where(eq(schema.providers.verificationStatus, "pending"));
  const [disp] = await db.execute<{ n: number; held: number }>(sql`select count(*)::int as n, coalesce(sum(j.amount + j.service_fee), 0)::int as held from disputes d join jobs j on j.id = d.job_id where d.status = 'open'`);
  const customer = alias(schema.users, "customer");
  const latest = await db
    .select({ j: schema.jobs, customer: customer.name, pro: schema.providers.businessName })
    .from(schema.jobs)
    .innerJoin(customer, eq(customer.id, schema.jobs.customerId))
    .leftJoin(schema.providers, eq(schema.providers.userId, schema.jobs.providerId))
    .where(city ? eq(schema.jobs.city, city) : undefined)
    .orderBy(desc(schema.jobs.createdAt))
    .limit(8);
  const change = k.prevGmv ? Math.round(((k.gmv - k.prevGmv) / k.prevGmv) * 100) : null;
  const order: JobStatus[] = ["requested", "quoted", "accepted", "paid", "in_progress", "payout_released", "reviewed", "disputed", "cancelled", "refunded"];
  const maxCount = Math.max(1, ...counts.map((c) => c.n));
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams({ ...(q.days ? { days: q.days } : {}), ...(city ? { city } : {}) });
    for (const [kk, v] of Object.entries(patch)) (v ? p.set(kk, v) : p.delete(kk));
    return `/admin?${p}`;
  };
  return (
    <div className="flex flex-col gap-[18px]">
      <PageTitle title="Marketplace overview">
        <div className="flex flex-wrap gap-1.5 text-sm">
          {[7, 30, 90].map((d) => (
            <Link key={d} href={link({ days: String(d) })} className={cx("rounded-[10px] px-3 py-2 font-semibold", d === days ? "bg-ink text-white" : "border border-line-2 bg-white")}>
              {d} days
            </Link>
          ))}
          <span className="w-2" />
          {[undefined, ...CITIES].map((c) => (
            <Link key={c ?? "all"} href={link({ city: c })} className={cx("rounded-[10px] px-3 py-2 font-semibold", c === city ? "bg-ink text-white" : "border border-line-2 bg-white")}>
              {c ?? "All cities"}
            </Link>
          ))}
        </div>
      </PageTitle>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
        <Stat label={`GMV, last ${days} days`} value={gbp(k.gmv)} sub={change == null ? "—" : <span className={change >= 0 ? "font-bold text-green-700" : "font-bold text-red-700"}>{change >= 0 ? "▲" : "▼"} {Math.abs(change)}% vs previous</span>} />
        <Stat label="Handly revenue" value={gbp(k.fees)} sub={k.gmv ? `${((k.fees / k.gmv) * 100).toFixed(1)}% take rate` : "commission + fees"} />
        <Stat label="Jobs completed" value={k.completed} sub={`${k.active} active right now`} href="/admin/jobs" />
        <Stat label="Pending verifications" value={pend?.n ?? 0} sub={pend?.oldest ? `oldest ${Math.round((Date.now() - new Date(pend.oldest).getTime()) / 3600000)} h` : "queue clear"} tone="purple" href="/admin/verification" />
        <Stat label="Open disputes" value={disp?.n ?? 0} sub={`${gbp(disp?.held ?? 0)} on hold`} tone="danger" href="/admin/disputes" />
      </div>
      <div className="flex flex-wrap gap-4">
        <section className="flex min-w-0 flex-[2_1_460px] flex-col gap-2.5 rounded-2xl bg-white p-[18px]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-bold">GMV and Handly revenue by week</h2>
            <span className="flex gap-3.5 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-[3px] w-3 bg-brand" />GMV</span>
              <span className="flex items-center gap-1.5"><span className="h-[3px] w-3 bg-[#D99A00]" />Revenue</span>
            </span>
          </div>
          <LineChart data={weeks.map((w) => ({ label: fmtDate(w.week), a: w.gmv, b: w.fees }))} format={(v) => (v >= 100000 ? `£${(v / 100000).toFixed(1)}k` : gbp(v))} label="Weekly GMV and revenue" />
        </section>
        <section className="flex min-w-0 flex-[1_1_280px] flex-col gap-2.5 rounded-2xl bg-white p-[18px]">
          <h2 className="font-bold">Jobs by status</h2>
          <div className="flex flex-col gap-2 text-[13px]">
            {order.map((st) => {
              const n = counts.find((c) => c.status === st)?.n ?? 0;
              return (
                <Link key={st} href={`/admin/jobs?status=${st}`} className="flex items-center gap-2 text-ink">
                  <span className="w-28">{STATUS[st].label}</span>
                  <span className="h-2.5 flex-1 rounded-full bg-mist">
                    <span className="block h-2.5 rounded-full" style={{ width: `${(n / maxCount) * 100}%`, background: BAR[st] }} />
                  </span>
                  <b className="w-7 text-right">{n}</b>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
      <section className="flex flex-col gap-2.5 rounded-2xl bg-white p-[18px]">
        <div className="flex justify-between">
          <h2 className="font-bold">Latest jobs</h2>
          <Link href="/admin/jobs" className="text-sm font-semibold text-brand">
            All jobs
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead className="text-[11px] uppercase tracking-wide text-muted">
              <tr className="border-b border-line">
                {["Job", "Customer", "Pro", "City", "Amount", "Fee", "Status"].map((h) => (
                  <th key={h} className={cx("px-2 py-2", ["Amount", "Fee"].includes(h) && "text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {latest.map(({ j, customer: cu, pro }) => (
                <tr key={j.id} className="border-b border-mist last:border-0">
                  <td className="px-2 py-2.5">
                    <Link href={`/admin/jobs/${j.id}`} className="font-semibold text-ink hover:text-brand">
                      {jobRef(j.number)} {j.title}
                    </Link>
                  </td>
                  <td className="px-2 py-2.5">{cu}</td>
                  <td className="px-2 py-2.5">{pro ?? "—"}</td>
                  <td className="px-2 py-2.5">{j.city}</td>
                  <td className="px-2 py-2.5 text-right">{j.amount ? gbp2(j.amount + j.serviceFee) : "—"}</td>
                  <td className="px-2 py-2.5 text-right">{j.amount ? gbp2(Math.round(j.amount * (j.commissionRate ?? 0)) + j.serviceFee) : "—"}</td>
                  <td className="px-2 py-2.5">
                    <StatusPill status={j.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
