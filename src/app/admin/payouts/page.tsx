import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageTitle, Pill, btn } from "@/components/ui";
import { fmtDate, gbp2 } from "@/lib/format";
import { runPayoutsAction } from "../actions";

export const metadata: Metadata = { title: "Payouts" };

export default async function Payouts({ searchParams }: { searchParams: Promise<{ ran?: string }> }) {
  const { ran } = await searchParams;
  const rows = await db
    .select({ p: schema.payouts, biz: schema.providers.businessName, bank: schema.providers.payoutBank })
    .from(schema.payouts)
    .innerJoin(schema.providers, eq(schema.providers.userId, schema.payouts.providerId))
    .orderBy(desc(schema.payouts.scheduledFor))
    .limit(200);
  const scheduled = rows.filter((r) => r.p.status === "scheduled");
  const groups = new Map<string, { biz: string; bank: string | null; total: number; n: number; date: Date }>();
  for (const r of scheduled) {
    const k = `${r.p.providerId}|${r.p.scheduledFor.toISOString()}`;
    const g = groups.get(k) ?? { biz: r.biz, bank: r.bank, total: 0, n: 0, date: r.p.scheduledFor };
    g.total += r.p.amount;
    g.n++;
    groups.set(k, g);
  }
  const total = scheduled.reduce((s, r) => s + r.p.amount, 0);
  const paid = rows.filter((r) => r.p.status === "paid").slice(0, 40);
  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Payouts" eyebrow={`${gbp2(total)} scheduled to ${groups.size} payouts`}>
        <form action={runPayoutsAction}>
          <button className={btn()} disabled={!scheduled.length}>Send this week&apos;s payouts</button>
        </form>
      </PageTitle>
      {ran && <p className="rounded-2xl bg-green-50 px-5 py-3 font-semibold text-green-800">{ran} payouts sent. Pros have been notified.</p>}
      <section className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-[11px] uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2.5">Pro</th><th className="px-4 py-2.5">Bank</th><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5">Jobs</th><th className="px-4 py-2.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {[...groups.values()].sort((a, b) => a.date.getTime() - b.date.getTime()).map((g) => (
              <tr key={g.biz + g.date.toISOString()} className="border-b border-mist last:border-0">
                <td className="px-4 py-3 font-semibold">{g.biz}</td>
                <td className="px-4 py-3">{g.bank ?? "Not connected"}</td>
                <td className="px-4 py-3">{fmtDate(g.date, "day")}</td>
                <td className="px-4 py-3">{g.n}</td>
                <td className="px-4 py-3 text-right font-bold">{gbp2(g.total)}</td>
              </tr>
            ))}
            {!groups.size && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">Nothing scheduled. Payouts appear here when customers confirm jobs.</td></tr>
            )}
          </tbody>
        </table>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-bold">Recently paid</h2>
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full min-w-[560px] text-left text-sm">
            <tbody>
              {paid.map((r) => (
                <tr key={r.p.id} className="border-b border-mist last:border-0">
                  <td className="px-4 py-2.5">{r.biz}</td>
                  <td className="px-4 py-2.5">{fmtDate(r.p.paidAt ?? r.p.scheduledFor, "long")}</td>
                  <td className="px-4 py-2.5"><Pill tone="green">Paid</Pill></td>
                  <td className="px-4 py-2.5 text-right font-semibold">{gbp2(r.p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
