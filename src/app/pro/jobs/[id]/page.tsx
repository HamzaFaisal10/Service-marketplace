import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireProvider } from "@/lib/auth";
import { getJobView } from "@/lib/job-view";
import { getSettings } from "@/lib/settings";
import { Timeline } from "@/components/job/timeline";
import { Chat } from "@/components/job/chat";
import { Photo } from "@/components/art";
import { StatusPill } from "@/components/ui";
import { fmtDateTime, gbp2, jobRef } from "@/lib/format";
import { DisputeResponse, StepButton } from "./buttons";

export const metadata: Metadata = { title: "Job" };

export default async function ProJob({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireProvider();
  const v = await getJobView(id);
  if (!v || v.job.providerId !== user.id) notFound();
  const { job, customer, category, dispute } = v;
  const s = await getSettings();
  const fee = Math.round((job.amount ?? 0) * (job.commissionRate ?? s.commission.basic));
  const canStart = job.status === "paid";
  const canFinish = job.status === "in_progress" && !job.providerFinishedAt;
  const showAddress = ["paid", "in_progress", "completed", "payout_released", "reviewed", "disputed"].includes(job.status);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Link href="/pro/jobs" className="text-sm font-semibold text-brand">
            ← Jobs
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold">{job.title}</h1>
            <StatusPill status={job.status} />
          </div>
          <span className="text-sm text-muted">
            {jobRef(job.number)} · {category?.name} · {showAddress ? `${job.address}, ${job.postcode}` : `${job.area}, ${job.postcode.split(" ")[0]}`}
            {job.scheduledAt ? ` · ${fmtDateTime(job.scheduledAt)}` : ""}
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {canStart && <StepButton jobId={job.id} step="start" label="Start job" />}
          {canFinish && <StepButton jobId={job.id} step="finish" label="Mark job finished" confirm="Tell the customer the job is finished? They'll be asked to confirm and release payment." />}
          {job.status === "in_progress" && job.providerFinishedAt && <span className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">Waiting for the customer to confirm. Payment releases automatically after {s.autoReleaseHours} hours.</span>}
        </div>
      </div>
      {dispute?.status === "open" && <DisputeResponse jobId={job.id} reason={dispute.reason} details={dispute.details} existing={dispute.providerResponse} />}
      <div className="flex flex-wrap items-start gap-5">
        <section className="flex min-w-[300px] max-w-[460px] flex-[1_1_380px] flex-col gap-4 rounded-[18px] bg-white p-6">
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div className="rounded-xl bg-mist p-3">
              <span className="text-xs text-muted">Job price</span>
              <b className="block text-base">{gbp2(job.amount)}</b>
            </div>
            <div className="rounded-xl bg-mist p-3">
              <span className="text-xs text-muted">Commission</span>
              <b className="block text-base">− {gbp2(fee)}</b>
            </div>
            <div className="rounded-xl bg-brand-100 p-3">
              <span className="text-xs text-brand">You get</span>
              <b className="block text-base">{gbp2(v.payout?.amount ?? (job.amount ?? 0) - fee)}</b>
            </div>
          </div>
          <h2 className="font-bold">Job timeline</h2>
          <Timeline steps={v.steps} />
          <div className="flex flex-col gap-1.5 rounded-xl bg-mist p-3.5 text-sm">
            <b>Details</b>
            {job.lineItems.map((l) => (
              <span key={l.label} className="flex justify-between">
                <span>{l.label}</span>
                <span>{gbp2(l.amount)}</span>
              </span>
            ))}
            {Object.entries(job.details).map(([k, val]) => (
              <span key={k}>
                {category?.fieldSchema.find((f) => f.key === k)?.label ?? "Option"}: <b>{val}</b>
              </span>
            ))}
            {job.description && <p className="leading-relaxed text-[#33443D]">{job.description}</p>}
            {job.photos.length > 0 && (
              <span className="flex flex-wrap gap-2">
                {job.photos.map((p, i) => (
                  <span key={i} className="block h-12 w-16 overflow-hidden rounded-lg">
                    <Photo src={p} slug={category?.slug} alt={`Job photo ${i + 1}`} />
                  </span>
                ))}
              </span>
            )}
          </div>
          {v.review && (
            <div className="flex flex-col gap-1 rounded-xl border border-line p-3.5 text-sm">
              <b>Review · ★ {v.review.rating}</b>
              <span className="text-[#33443D]">{v.review.text}</span>
              <Link href="/pro/reviews" className="font-semibold text-brand">
                {v.review.providerReply ? "View reply" : "Reply to this review"}
              </Link>
            </div>
          )}
        </section>
        <div className="min-w-0 flex-[999_1_520px]">
          <Chat
            jobId={job.id}
            me={user.id}
            other={{ name: customer!.name, hue: customer!.avatarHue, sub: `Customer · ${job.area}` }}
            initial={v.messages}
            initialStatus={job.status}
            disabled={["cancelled", "refunded"].includes(job.status) ? "This job is closed." : undefined}
          />
        </div>
      </div>
    </div>
  );
}
