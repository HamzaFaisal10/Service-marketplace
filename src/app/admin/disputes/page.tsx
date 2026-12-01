import Link from "next/link";
import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { Photo } from "@/components/art";
import { Empty, PageTitle, Pill, cx } from "@/components/ui";
import { fmtDateTime, gbp2, jobRef, timeAgo } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { ResolveForm } from "./form";

export const metadata: Metadata = { title: "Disputes" };

export default async function Disputes({ searchParams }: { searchParams: Promise<{ id?: string; tab?: string }> }) {
  const q = await searchParams;
  const tab = q.tab === "resolved" ? "resolved" : "open";
  const customer = alias(schema.users, "customer");
  const rows = await db
    .select({ d: schema.disputes, j: schema.jobs, customer: customer.name, pro: schema.providers.businessName })
    .from(schema.disputes)
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.disputes.jobId))
    .innerJoin(customer, eq(customer.id, schema.jobs.customerId))
    .leftJoin(schema.providers, eq(schema.providers.userId, schema.jobs.providerId))
    .where(eq(schema.disputes.status, tab))
    .orderBy(desc(schema.disputes.createdAt));
  const sel = rows.find((r) => r.d.id === q.id) ?? rows[0];
  const msgs = sel ? await db.select().from(schema.messages).where(eq(schema.messages.jobId, sel.j.id)).orderBy(asc(schema.messages.createdAt)) : [];
  const s = await getSettings();
  const total = sel ? (sel.j.amount ?? 0) + sel.j.serviceFee : 0;
  const rate = sel?.j.commissionRate ?? s.commission.basic;
  return (
    <div className="flex flex-col gap-4">
      <PageTitle title="Disputes" eyebrow={tab === "open" ? `${rows.length} open · aim to resolve within 3 working days` : "Resolved"}>
        <div className="flex gap-1 rounded-xl bg-white p-1 text-sm font-semibold">
          <Link href="/admin/disputes" className={cx("rounded-lg px-3 py-2", tab === "open" && "bg-ink text-white")}>
            Open
          </Link>
          <Link href="/admin/disputes?tab=resolved" className={cx("rounded-lg px-3 py-2", tab === "resolved" && "bg-ink text-white")}>
            Resolved
          </Link>
        </div>
      </PageTitle>
      {!sel ? (
        <Empty title={tab === "open" ? "No open disputes" : "Nothing resolved yet"} />
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex min-w-0 max-w-[360px] flex-[1_1_300px] flex-col gap-2.5">
            {rows.map((r) => (
              <Link key={r.d.id} href={`/admin/disputes?tab=${tab}&id=${r.d.id}`} className={cx("flex flex-col gap-1.5 rounded-2xl bg-white p-4 text-ink", r.d.id === sel.d.id ? "border-2 border-danger" : "border border-line")}>
                <span className="flex justify-between gap-2">
                  <b>
                    {jobRef(r.j.number)} {r.j.title}
                  </b>
                  <b>{gbp2((r.j.amount ?? 0) + r.j.serviceFee)}</b>
                </span>
                <span className="text-[13px] text-muted">
                  {r.customer} vs {r.pro}
                </span>
                <span className="text-xs font-bold text-red-700">
                  Opened {timeAgo(r.d.createdAt)} · {r.d.reason}
                </span>
              </Link>
            ))}
          </div>
          <section className="flex min-w-0 flex-[999_1_480px] flex-col gap-4 rounded-2xl bg-white p-[22px]">
            <div className="flex flex-wrap justify-between gap-3">
              <div className="flex flex-col">
                <Link href={`/admin/jobs/${sel.j.id}`} className="text-[19px] font-bold text-ink hover:text-brand">
                  {sel.j.title}
                </Link>
                <span className="text-[13px] text-muted">
                  {jobRef(sel.j.number)} · {sel.j.city} {sel.j.postcode.split(" ")[0]} · paid {gbp2(total)} {sel.j.paidAt ? `on ${fmtDateTime(sel.j.paidAt)}` : ""}
                </span>
              </div>
              <Pill tone={sel.d.status === "open" ? "red" : "green"}>{sel.d.status === "open" ? "Disputed" : `Resolved · ${sel.d.resolution}`}</Pill>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 rounded-xl bg-blue-50 p-3.5 text-sm leading-relaxed">
                <b className="text-blue-700">Customer · {sel.customer}</b>
                <span>&ldquo;{sel.d.details}&rdquo;</span>
                {sel.d.evidence.length > 0 && (
                  <span className="flex flex-wrap gap-1.5">
                    {sel.d.evidence.map((e, i) => (
                      <span key={i} className="block h-12 w-16 overflow-hidden rounded-lg">
                        <Photo src={e} alt={`Evidence ${i + 1}`} />
                      </span>
                    ))}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1.5 rounded-xl bg-amber-50 p-3.5 text-sm leading-relaxed">
                <b className="text-amber-700">Pro · {sel.pro}</b>
                <span>{sel.d.providerResponse ? `“${sel.d.providerResponse}”` : "No response yet."}</span>
              </div>
            </div>
            <div className="flex max-h-[220px] flex-col gap-1.5 overflow-y-auto rounded-xl border border-line p-3.5 text-[13px]">
              <b className="text-sm">Job chat and history</b>
              {msgs.map((m) => (
                <span key={m.id} className={m.system ? "text-amber-800" : "text-[#33443D]"}>
                  <span className="text-muted">{fmtDateTime(m.createdAt)} · </span>
                  {m.system ? m.body : `${m.senderId === sel.j.customerId ? sel.customer.split(" ")[0] : sel.pro}: ${m.body || "sent a photo"}`}
                </span>
              ))}
            </div>
            {sel.d.status === "open" ? (
              <ResolveForm disputeId={sel.d.id} total={total} amount={sel.j.amount ?? 0} rate={rate} pro={sel.pro ?? "the pro"} customer={sel.customer.split(" ")[0]!} />
            ) : (
              <p className="rounded-xl bg-mist px-4 py-3 text-sm">
                <b>Decision:</b> {sel.d.resolutionNote} {sel.d.refundAmount ? `· ${gbp2(sel.d.refundAmount)} refunded` : ""}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
