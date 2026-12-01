import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getJobView } from "@/lib/job-view";
import { Timeline } from "@/components/job/timeline";
import { Photo } from "@/components/art";
import { StatusPill } from "@/components/ui";
import { fmtDateTime, gbp2, jobRef } from "@/lib/format";
import { RefundForm } from "./refund";

export const metadata: Metadata = { title: "Job" };

export default async function AdminJob({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await getJobView(id);
  if (!v) notFound();
  const { job, customer, provider, category } = v;
  const refundable = v.payments.reduce((s, p) => s + p.amount - p.refundedAmount, 0);
  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/jobs" className="text-sm font-semibold text-brand">
        ← All jobs
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold">{job.title}</h1>
        <StatusPill status={job.status} />
      </div>
      <span className="text-sm text-muted">
        {jobRef(job.number)} · {category?.name} · {job.address}, {job.postcode} · created {fmtDateTime(job.createdAt)}
      </span>
      <div className="flex flex-wrap items-start gap-4">
        <section className="flex min-w-[300px] flex-[1_1_360px] flex-col gap-4 rounded-2xl bg-white p-5">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-mist p-3">
              <span className="text-xs text-muted">Customer</span>
              <b className="block">{customer?.name}</b>
              <span className="text-xs text-muted">{customer?.email}</span>
            </div>
            <div className="rounded-xl bg-mist p-3">
              <span className="text-xs text-muted">Pro</span>
              <b className="block">{provider?.businessName ?? "Not chosen"}</b>
              {provider && <span className="text-xs text-muted">{provider.plan === "pro" ? "Pro plan" : "Basic plan"}</span>}
            </div>
          </div>
          <Timeline steps={v.steps} />
        </section>
        <section className="flex min-w-[300px] flex-[1_1_360px] flex-col gap-3 rounded-2xl bg-white p-5 text-sm">
          <b className="text-base">Money</b>
          {v.payments.map((p) => (
            <span key={p.id} className="flex justify-between">
              <span>
                {p.kind} · {p.cardBrand} ••{p.cardLast4} · <span className="font-mono text-xs">{p.reference}</span> · {p.status}
              </span>
              <b>{gbp2(p.amount)}</b>
            </span>
          ))}
          {v.refunds.map((r) => (
            <span key={r.id} className="flex justify-between text-green-700">
              <span>Refund · {r.reason}</span>
              <b>− {gbp2(r.amount)}</b>
            </span>
          ))}
          {v.payout && (
            <span className="flex justify-between">
              <span>Payout to pro · {v.payout.status}</span>
              <b>{gbp2(v.payout.amount)}</b>
            </span>
          )}
          {!v.payments.length && <span className="text-muted">No payments yet.</span>}
          {refundable > 0 && <RefundForm jobId={job.id} max={refundable} />}
          <b className="mt-2 text-base">Messages</b>
          <div className="flex max-h-[360px] flex-col gap-2 overflow-y-auto">
            {v.messages.map((m) => (
              <div key={m.id} className={m.system ? "text-amber-800" : ""}>
                <span className="text-xs text-muted">{fmtDateTime(m.createdAt)} · </span>
                {m.system ? m.body : `${m.senderId === job.customerId ? customer?.name.split(" ")[0] : provider?.businessName}: ${m.body}`}
                {m.imageUrl && (
                  <span className="mt-1 block h-16 w-24 overflow-hidden rounded-lg">
                    <Photo src={m.imageUrl} alt="Chat photo" />
                  </span>
                )}
              </div>
            ))}
            {!v.messages.length && <span className="text-muted">No messages.</span>}
          </div>
        </section>
      </div>
    </div>
  );
}
