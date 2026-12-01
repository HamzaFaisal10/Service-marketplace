import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { SiteHeader } from "@/components/site-header";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { fmtDateTime } from "@/lib/format";
import { CheckoutForm } from "./form";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  const user = await requireUser("customer");
  const job = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, jobId) });
  if (!job || job.customerId !== user.id) notFound();
  if (job.status !== "accepted") redirect(`/account/jobs/${job.id}`);
  const pro = await db.query.providers.findFirst({ where: eq(schema.providers.userId, job.providerId!) });
  const s = await getSettings();
  const total = job.amount! + job.serviceFee;
  return (
    <div className="min-h-screen bg-mist">
      <SiteHeader active="My jobs" />
      <main className="mx-auto flex max-w-[1100px] flex-col gap-6 px-5 pb-16 pt-7 sm:px-12">
        <div className="flex flex-col gap-1.5">
          <Link href={job.type === "quote" ? `/account/jobs/${job.id}/quotes` : `/pros/${pro?.slug}`} className="text-sm font-semibold text-brand">
            ← {job.type === "quote" ? "Back to quotes" : pro?.businessName}
          </Link>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Checkout</h1>
        </div>
        <CheckoutForm
          jobId={job.id}
          number={job.number}
          title={job.title}
          when={job.scheduledAt ? fmtDateTime(job.scheduledAt) : job.preferredDate ?? ""}
          proName={pro?.businessName ?? ""}
          proHue={pro?.hue ?? 160}
          lines={job.lineItems}
          serviceFee={job.serviceFee}
          total={total}
          deposit={Math.round(total * s.depositPct)}
          depositPct={Math.round(s.depositPct * 100)}
          credit={Math.min(user.creditPence, total)}
          savedLast4={user.cardLast4}
          postcode={user.postcode ?? ""}
          autoRelease={s.autoReleaseHours}
        />
      </main>
    </div>
  );
}
