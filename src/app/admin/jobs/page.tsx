import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { PageTitle, StatusPill, cx } from "@/components/ui";
import { STATUS, fmtDate, gbp2, jobRef } from "@/lib/format";
import type { JobStatus } from "@/db/schema";

export const metadata: Metadata = { title: "Jobs" };

export default async function AdminJobs({ searchParams }: { searchParams: Promise<{ status?: string; city?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const customer = alias(schema.users, "customer");
  const conds: SQL[] = [];
  if (sp.status && sp.status in STATUS) conds.push(eq(schema.jobs.status, sp.status as JobStatus));
  if (sp.city) conds.push(eq(schema.jobs.city, sp.city));
  if (sp.q) conds.push(or(ilike(schema.jobs.title, `%${sp.q}%`), ilike(customer.name, `%${sp.q}%`), ilike(schema.providers.businessName, `%${sp.q}%`))!);
  const page = Math.max(1, Number(sp.page) || 1);
  const per = 25;
  const where = conds.length ? and(...conds) : undefined;
  const base = db
    .select({ j: schema.jobs, customer: customer.name, pro: schema.providers.businessName, cat: schema.categories.name })
    .from(schema.jobs)
    .innerJoin(customer, eq(customer.id, schema.jobs.customerId))
    .innerJoin(schema.categories, eq(schema.categories.id, schema.jobs.categoryId))
    .leftJoin(schema.providers, eq(schema.providers.userId, schema.jobs.providerId))
    .where(where);
  const rows = await base.orderBy(desc(schema.jobs.createdAt)).limit(per).offset((page - 1) * per);
  const [{ n }] = (await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.jobs)
    .innerJoin(customer, eq(customer.id, schema.jobs.customerId))
    .leftJoin(schema.providers, eq(schema.providers.userId, schema.jobs.providerId))
    .where(where)) as [{ n: number }];
  const pages = Math.max(1, Math.ceil(n / per));
  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/jobs?${p}`;
  };
  return (
    <div className="flex flex-col gap-4">
      <PageTitle title="Jobs" eyebrow={`${n} jobs`}>
        <a href={`/admin/reports/export?type=jobs`} className="rounded-xl border border-line-2 bg-white px-4 py-2.5 text-sm font-semibold">
          Export CSV
        </a>
      </PageTitle>
      <form className="flex flex-wrap gap-2" action="/admin/jobs">
        <input name="q" defaultValue={sp.q} placeholder="Search job, customer or pro" className="min-w-[240px] flex-1 rounded-xl border border-line-2 bg-white px-3.5 py-2.5" />
        <select name="status" defaultValue={sp.status ?? ""} className="rounded-xl border border-line-2 bg-white px-3 py-2.5 font-semibold">
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <select name="city" defaultValue={sp.city ?? ""} className="rounded-xl border border-line-2 bg-white px-3 py-2.5 font-semibold">
          <option value="">All cities</option>
          {["Leeds", "Manchester", "Birmingham"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button className="rounded-xl bg-ink px-4 py-2.5 font-bold text-white">Filter</button>
      </form>
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[900px] text-left text-[13px]">
          <thead className="text-[11px] uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              {["Job", "Category", "Customer", "Pro", "City", "Created", "Amount", "Status"].map((h) => (
                <th key={h} className={cx("px-3 py-2.5", h === "Amount" && "text-right")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ j, customer: cu, pro, cat }) => (
              <tr key={j.id} className="border-b border-mist last:border-0 hover:bg-[#FAFCFB]">
                <td className="px-3 py-2.5">
                  <Link href={`/admin/jobs/${j.id}`} className="font-semibold text-ink hover:text-brand">
                    {jobRef(j.number)} · {j.title}
                  </Link>
                </td>
                <td className="px-3 py-2.5">{cat}</td>
                <td className="px-3 py-2.5">{cu}</td>
                <td className="px-3 py-2.5">{pro ?? "—"}</td>
                <td className="px-3 py-2.5">{j.city}</td>
                <td className="px-3 py-2.5">{fmtDate(j.createdAt)}</td>
                <td className="px-3 py-2.5 text-right">{j.amount ? gbp2(j.amount + j.serviceFee) : "—"}</td>
                <td className="px-3 py-2.5">
                  <StatusPill status={j.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap gap-1.5">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link key={p} href={qs({ page: String(p) })} className={cx("flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold", p === page ? "bg-ink text-white" : "border border-line-2 bg-white")}>
              {p}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
