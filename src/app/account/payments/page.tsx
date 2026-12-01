import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Empty, PageTitle, Pill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { fmtDate, gbp2, jobRef } from "@/lib/format";

export const metadata: Metadata = { title: "Payments" };

export default async function Payments() {
  const user = await requireUser("customer");
  const rows = await db
    .select({ p: schema.payments, title: schema.jobs.title, number: schema.jobs.number, jobId: schema.jobs.id })
    .from(schema.payments)
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.payments.jobId))
    .where(eq(schema.jobs.customerId, user.id))
    .orderBy(desc(schema.payments.createdAt));
  const tone = { held: "brand", released: "green", refunded: "grey", partially_refunded: "amber" } as const;
  const label = { held: "Held", released: "Paid to pro", refunded: "Refunded", partially_refunded: "Part refunded" } as const;
  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Payments and receipts" />
      {user.cardLast4 && <p className="text-sm text-muted">Saved card: Visa ending {user.cardLast4}</p>}
      {rows.length ? (
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr className="border-b border-line">
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Job</th>
                <th className="px-5 py-3">Card</th>
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ p, title, number, jobId }) => (
                <tr key={p.id} className="border-b border-mist last:border-0">
                  <td className="px-5 py-3.5">{fmtDate(p.createdAt, "long")}</td>
                  <td className="px-5 py-3.5">
                    <Link href={`/account/jobs/${jobId}`} className="font-semibold text-ink hover:text-brand">
                      {title}
                    </Link>
                    <span className="block text-xs text-muted">
                      {jobRef(number)} · {p.kind === "deposit" ? "Deposit" : p.kind === "balance" ? "Balance" : "Full payment"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {p.cardBrand} ••{p.cardLast4}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs">{p.reference}</td>
                  <td className="px-5 py-3.5 text-right font-bold">
                    {gbp2(p.amount)}
                    {p.refundedAmount > 0 && <span className="block text-xs font-semibold text-green-700">− {gbp2(p.refundedAmount)} refunded</span>}
                  </td>
                  <td className="px-5 py-3.5">
                    <Pill tone={tone[p.status]}>{label[p.status]}</Pill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No payments yet" />
      )}
    </div>
  );
}
