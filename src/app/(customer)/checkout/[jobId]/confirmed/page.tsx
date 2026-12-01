import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import { db, schema } from "@/db";
import { SiteHeader } from "@/components/site-header";
import { btn } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { fmtDateTime, gbp2 } from "@/lib/format";

export const metadata: Metadata = { title: "Booking confirmed" };

export default async function Confirmed({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const user = await requireUser("customer");
  const job = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, jobId) });
  if (!job || job.customerId !== user.id) notFound();
  const pro = await db.query.providers.findFirst({ where: eq(schema.providers.userId, job.providerId!) });
  const [payment] = await db.select().from(schema.payments).where(eq(schema.payments.jobId, jobId)).orderBy(desc(schema.payments.createdAt)).limit(1);
  return (
    <div className="min-h-screen bg-mist">
      <SiteHeader active="My jobs" />
      <main className="mx-auto flex max-w-[720px] flex-col gap-5 px-5 pb-16 pt-12">
        <div className="flex flex-col items-center gap-5 rounded-3xl bg-white p-8 text-center sm:p-10">
          <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-green-100">
            <Check size={38} strokeWidth={2.6} className="text-done" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-4xl font-bold">You&apos;re booked in</h1>
            <p className="text-base leading-relaxed text-muted">
              {pro?.businessName} will see you {job.scheduledAt ? <b className="text-ink">{fmtDateTime(job.scheduledAt)}</b> : <b className="text-ink">{job.preferredDate?.toLowerCase()}</b>}. Your receipt is in your notifications.
            </p>
          </div>
          <div className="grid w-full gap-2.5 text-left sm:grid-cols-3">
            {[
              ["Paid", gbp2(payment?.amount ?? 0)],
              ["Status", job.payMode === "deposit" ? "Deposit held" : "Paid · held"],
              ["Booking", `HJ-${20000 + job.number}`],
            ].map(([l, v]) => (
              <div key={l} className="flex flex-col gap-1 rounded-2xl bg-mist p-3.5">
                <span className="text-xs text-muted">{l}</span>
                <b className="text-lg">{v}</b>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <Link href={`/account/jobs/${job.id}`} className={btn({ size: "lg" })}>
              View job and chat
            </Link>
            <Link href="/account" className={btn({ size: "lg", variant: "ghost" })}>
              Go to my jobs
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-3.5 rounded-[18px] bg-white p-6">
          <b>What happens now</b>
          {[
            ["bg-done", "Your money is held safely by Handly. The pro can't receive it yet."],
            ["bg-progress", "On the day, the pro marks the job as started and then finished."],
            ["bg-brand", "You confirm it's done (or open a dispute). Then we pay the pro and ask for your review."],
          ].map(([c, t]) => (
            <div key={t} className="flex gap-3 text-sm leading-snug">
              <span className={`mt-1 h-2.5 w-2.5 flex-none rounded-full ${c}`} />
              {t}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
