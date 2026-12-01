import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { heldForProvider, payoutSummary } from "@/lib/pro-queries";
import { getSettings } from "@/lib/settings";
import { PageTitle, Pill, StatusPill, btn } from "@/components/ui";
import { fmtDate, gbp, gbp2 } from "@/lib/format";

export const metadata: Metadata = { title: "Earnings" };

export default async function Earnings() {
  const { user, provider } = await requireProvider();
  const [pay, held, s] = await Promise.all([payoutSummary(user.id), heldForProvider(user.id), getSettings()]);
  const rows = await db
    .select({ j: schema.jobs, customer: schema.users.name })
    .from(schema.jobs)
    .innerJoin(schema.users, eq(schema.users.id, schema.jobs.customerId))
    .where(eq(schema.jobs.providerId, user.id))
    .orderBy(desc(schema.jobs.createdAt))
    .limit(30);
  const money = rows.filter((r) => r.j.amount && !["accepted", "declined"].includes(r.j.status));
  const saved = provider.plan === "pro" ? pay.all.reduce((t, p) => t + Math.round((p.amount / (1 - s.commission.pro)) * (s.commission.basic - s.commission.pro)), 0) : 0;
  const history = new Map<string, number>();
  for (const p of pay.all.filter((p) => p.status === "paid").reverse()) history.set(fmtDate(p.scheduledFor, "day"), (history.get(fmtDate(p.scheduledFor, "day")) ?? 0) + p.amount);
  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Earnings & payouts">
        <a href="/pro/earnings/export" className={btn({ variant: "ghost" })}>
          Download CSV
        </a>
        <span className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold">
          <span className={`h-2 w-2 rounded-full ${provider.payoutConnected ? "bg-done" : "bg-danger"}`} />
          {provider.payoutConnected ? `Payouts to ${provider.payoutBank}` : "Payout account not connected"}
        </span>
      </PageTitle>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
        <div className="flex flex-col gap-1 rounded-2xl bg-ink p-5 text-white">
          <span className="text-[13px] text-[#B9CCC4]">{pay.next ? `Next payout · ${fmtDate(pay.next, "day")}` : "Next payout"}</span>
          <b className="font-display text-[32px]">{gbp2(pay.nextAmount)}</b>
          <span className="text-[13px] font-semibold text-accent">{pay.nextCount} completed job{pay.nextCount === 1 ? "" : "s"}</span>
        </div>
        <div className="flex flex-col gap-1 rounded-2xl bg-white p-5">
          <span className="text-[13px] text-muted">Held for jobs in progress</span>
          <b className="font-display text-[32px]">{gbp2(held)}</b>
          <span className="text-[13px] text-muted">released when customers confirm</span>
        </div>
        <div className="flex flex-col gap-1 rounded-2xl bg-white p-5">
          <span className="text-[13px] text-muted">Paid out in {new Date().getFullYear()}</span>
          <b className="font-display text-[32px]">{gbp(pay.paidYear)}</b>
          <span className="text-[13px] text-muted">from {pay.paidYearCount} jobs</span>
        </div>
        {provider.plan === "pro" ? (
          <div className="flex flex-col gap-1 rounded-2xl bg-white p-5">
            <span className="text-[13px] text-muted">Commission saved on Pro</span>
            <b className="font-display text-[32px]">{gbp(saved)}</b>
            <span className="text-[13px] text-muted">vs {Math.round(s.commission.basic * 100)}% on Basic</span>
          </div>
        ) : (
          <Link href="/pro/plan" className="flex flex-col gap-1 rounded-2xl border-2 border-accent bg-white p-5 text-ink">
            <span className="text-[13px] text-muted">Your commission</span>
            <b className="font-display text-[32px]">{Math.round(s.commission.basic * 100)}%</b>
            <span className="text-[13px] font-semibold text-brand">Pay {Math.round(s.commission.pro * 100)}% on Pro →</span>
          </Link>
        )}
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 rounded-[18px] bg-white p-[22px]">
          <h2 className="text-lg font-bold">Recent jobs</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr className="border-b border-line">
                  <th className="px-2 py-2.5">Date</th>
                  <th className="px-2 py-2.5">Job</th>
                  <th className="px-2 py-2.5 text-right">Price</th>
                  <th className="px-2 py-2.5 text-right">Commission</th>
                  <th className="px-2 py-2.5 text-right">You get</th>
                  <th className="px-2 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {money.map(({ j, customer }) => {
                  const fee = Math.round(j.amount! * (j.commissionRate ?? s.commission.basic));
                  return (
                    <tr key={j.id} className="border-b border-mist last:border-0">
                      <td className="px-2 py-3">{fmtDate(j.scheduledAt ?? j.createdAt)}</td>
                      <td className="px-2 py-3">
                        <Link href={`/pro/jobs/${j.id}`} className="text-ink hover:text-brand">
                          {j.title} · {customer.split(" ")[0]} {customer.split(" ")[1]?.[0]}.
                        </Link>
                      </td>
                      <td className="px-2 py-3 text-right">{gbp2(j.amount)}</td>
                      <td className="px-2 py-3 text-right text-muted">− {gbp2(fee)}</td>
                      <td className="px-2 py-3 text-right font-bold">{["cancelled", "refunded"].includes(j.status) ? gbp2(0) : gbp2(j.amount! - fee)}</td>
                      <td className="px-2 py-3">
                        <StatusPill status={j.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        <aside className="flex min-w-[280px] flex-[1_1_300px] flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-[18px] border-2 border-accent bg-white p-[22px]">
            <div className="flex items-center justify-between">
              <b className="text-[17px]">{provider.plan === "pro" ? "Pro plan" : "Basic plan"}</b>
              {provider.plan === "pro" && <Pill tone="accent">Featured</Pill>}
            </div>
            <span className="text-sm leading-relaxed text-[#33443D]">
              {provider.plan === "pro"
                ? `${gbp(s.proPlanPrice)} a month · ${Math.round(s.commission.pro * 100)}% commission · featured in search`
                : `Free · ${Math.round(s.commission.basic * 100)}% commission per job`}
            </span>
            {provider.planRenewsAt && <span className="text-[13px] text-muted">Renews {fmtDate(provider.planRenewsAt, "long")}</span>}
            <Link href="/pro/plan" className={btn({ variant: "ghost" })}>
              Manage plan
            </Link>
          </div>
          <div className="flex flex-col gap-2.5 rounded-[18px] bg-white p-[22px] text-sm">
            <b className="text-[17px]">Payout history</b>
            {[...history.entries()].slice(0, 6).map(([d, a]) => (
              <span key={d} className="flex justify-between">
                <span>{d}</span>
                <b>{gbp2(a)}</b>
              </span>
            ))}
            {history.size === 0 && <span className="text-muted">Your first payout will appear here.</span>}
            <span className="text-[13px] text-muted">Payouts run every Monday.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
