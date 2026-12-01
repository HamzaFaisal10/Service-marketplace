import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Avatar, Pill, StatusPill, btn } from "@/components/ui";
import { Photo } from "@/components/art";
import { Timeline } from "@/components/job/timeline";
import { Chat } from "@/components/job/chat";
import { requireUser } from "@/lib/auth";
import { getJobView } from "@/lib/job-view";
import { fmtDateTime, gbp2, jobRef, responseLabel } from "@/lib/format";
import { CancelButton, CompleteButton } from "./buttons";

export const metadata: Metadata = { title: "Job" };

export default async function JobPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string; reviewed?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser("customer");
  const v = await getJobView(id);
  if (!v || v.job.customerId !== user.id) notFound();
  const { job, provider, providerUser, category, quotes, dispute, review } = v;
  const pendingQuotes = quotes.filter((q) => q.status === "pending").length;
  const canComplete = job.status === "in_progress" || (job.status === "paid" && job.scheduledAt && job.scheduledAt < new Date());
  const canDispute = ["paid", "in_progress"].includes(job.status);
  const canCancel = ["requested", "quoted", "accepted"].includes(job.status) || (job.status === "paid" && (!job.scheduledAt || job.scheduledAt.getTime() - Date.now() > 48 * 3600_000));

  return (
    <div className="flex flex-col gap-5">
      {sp.posted && (
        <p className="rounded-2xl bg-green-50 px-5 py-4 font-semibold text-green-800">
          Your job is live. Verified pros nearby have been told, and you&apos;ll be notified as quotes arrive.
        </p>
      )}
      {sp.reviewed && <p className="rounded-2xl bg-green-50 px-5 py-4 font-semibold text-green-800">Thanks for your review. It&apos;s now on {provider?.businessName}&apos;s profile.</p>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link href="/account" className="text-sm font-semibold text-brand">
            ← My jobs
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold">{job.title}</h1>
            <StatusPill status={job.status} />
          </div>
          <span className="text-sm text-muted">
            {jobRef(job.number)} · {category?.name} · {job.address ? `${job.address}, ` : ""}
            {job.postcode}
            {job.scheduledAt ? ` · ${fmtDateTime(job.scheduledAt)}` : job.preferredDate ? ` · ${job.preferredDate}` : ""}
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {["requested", "quoted"].includes(job.status) && (
            <Link href={`/account/jobs/${job.id}/quotes`} className={btn()}>
              {pendingQuotes ? `Compare ${pendingQuotes} quote${pendingQuotes === 1 ? "" : "s"}` : "View quotes"}
            </Link>
          )}
          {job.status === "accepted" && (
            <Link href={`/checkout/${job.id}`} className={btn()}>
              Pay to confirm
            </Link>
          )}
          {canDispute && (
            <Link href={`/account/jobs/${job.id}/dispute`} className={btn({ variant: "ghost", className: "text-red-700" })}>
              Open a dispute
            </Link>
          )}
          {canComplete && <CompleteButton jobId={job.id} deposit={job.payMode === "deposit"} />}
          {job.status === "payout_released" && !review && (
            <Link href={`/account/jobs/${job.id}/review`} className={btn()}>
              Leave a review
            </Link>
          )}
          {canCancel && <CancelButton jobId={job.id} paid={job.status === "paid"} />}
        </div>
      </div>
      {dispute && (
        <div className={`rounded-2xl px-5 py-4 text-sm ${dispute.status === "open" ? "bg-red-50 text-red-800" : "bg-mist text-ink"}`}>
          <b>{dispute.status === "open" ? "Dispute open: " : "Dispute resolved: "}</b>
          {dispute.status === "open" ? "Payment is on hold while our team reviews both sides. We aim to reply within 3 working days." : dispute.resolutionNote}
        </div>
      )}
      <div className="flex flex-wrap items-start gap-5">
        <section className="flex min-w-[300px] max-w-[460px] flex-[1_1_380px] flex-col gap-[18px] rounded-[18px] bg-white p-6">
          {provider ? (
            <Link href={`/pros/${provider.slug}`} className="flex items-center gap-3 border-b border-line pb-4">
              <Avatar name={provider.businessName} hue={provider.hue} size={48} square />
              <div className="flex flex-1 flex-col">
                <b>{provider.businessName}</b>
                <span className="text-[13px] text-muted">
                  {provider.ratingCount ? <><b className="text-star">★ {provider.ratingAvg.toFixed(1)}</b> · </> : null}✓ Verified{provider.accreditation ? ` · ${provider.accreditation}` : ""}
                </span>
              </div>
              {job.amount != null && <b className="text-lg">{gbp2(job.amount + job.serviceFee)}</b>}
            </Link>
          ) : (
            <div className="flex items-center justify-between border-b border-line pb-4">
              <span className="text-sm text-muted">No pro chosen yet</span>
              <Pill tone="blue">{quotes.length} quote{quotes.length === 1 ? "" : "s"}</Pill>
            </div>
          )}
          <h2 className="text-base font-bold">Job timeline</h2>
          <Timeline steps={v.steps} />
          <div className="flex flex-col gap-1.5 rounded-xl bg-mist p-3.5 text-sm">
            <b>Job details</b>
            {Object.entries(job.details).map(([k, val]) => {
              const f = category?.fieldSchema.find((x) => x.key === k);
              return (
                <span key={k} className="text-[#33443D]">
                  {f?.label ?? "Option"}: <b>{val}</b>
                </span>
              );
            })}
            {job.description && <p className="leading-relaxed text-[#33443D]">{job.description}</p>}
            {job.photos.length > 0 && (
              <span className="mt-1 flex flex-wrap gap-2">
                {job.photos.map((p, i) => (
                  <span key={i} className="block h-12 w-16 overflow-hidden rounded-lg">
                    <Photo src={p} slug={category?.slug} alt={`Job photo ${i + 1}`} />
                  </span>
                ))}
              </span>
            )}
          </div>
          {v.payments.length > 0 && (
            <div className="flex flex-col gap-1.5 text-sm">
              <b>Payments</b>
              {v.payments.map((p) => (
                <span key={p.id} className="flex justify-between text-[#33443D]">
                  <span>
                    {p.kind === "deposit" ? "Deposit" : p.kind === "balance" ? "Balance" : "Payment"} · {p.cardBrand} ••{p.cardLast4}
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
            </div>
          )}
        </section>
        <div className="min-w-0 flex-[999_1_520px]">
          {provider && providerUser ? (
            <Chat
              jobId={job.id}
              me={user.id}
              other={{ name: providerUser.name, hue: provider.hue, sub: provider.responseMins != null ? `${provider.businessName} · usually replies in ${responseLabel(provider.responseMins)}` : provider.businessName }}
              initial={v.messages}
              initialStatus={job.status}
              disabled={["cancelled", "refunded"].includes(job.status) ? "This job is closed." : undefined}
            />
          ) : (
            <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-[18px] bg-white p-8 text-center">
              <b className="text-lg">{pendingQuotes ? "Quotes are in" : "Waiting for quotes"}</b>
              <p className="max-w-sm text-sm text-muted">
                {pendingQuotes ? "Compare them side by side and accept the one you like. Chat opens once you've chosen a pro." : "Pros near you have been told about your job. Chat opens once you accept a quote."}
              </p>
              {job.status !== "cancelled" && (
                <Link href={`/account/jobs/${job.id}/quotes`} className={btn()}>
                  {pendingQuotes ? "Compare quotes" : "View job"}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
