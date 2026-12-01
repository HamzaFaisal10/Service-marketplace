import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { gbp2 } from "@/lib/format";
import { Avatar } from "@/components/ui";
import { ReviewForm } from "./form";

export const metadata: Metadata = { title: "Leave a review" };

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("customer");
  const job = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, id) });
  if (!job || job.customerId !== user.id) notFound();
  if (job.status === "reviewed") redirect(`/account/jobs/${id}`);
  if (!["completed", "payout_released"].includes(job.status)) redirect(`/account/jobs/${id}`);
  const pro = await db.query.providers.findFirst({ where: eq(schema.providers.userId, job.providerId!) });
  const payout = await db.query.payouts.findFirst({ where: eq(schema.payouts.jobId, id) });
  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6 rounded-3xl bg-white p-6 sm:p-9">
      <div className="flex items-center gap-3.5">
        <Avatar name={pro!.businessName} hue={pro!.hue} size={56} square />
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] font-bold text-green-700">Job complete{payout ? ` · ${gbp2(payout.amount)} released to the pro` : ""}</span>
          <h1 className="font-display text-[28px] font-bold">How did {pro!.businessName} do?</h1>
        </div>
      </div>
      <ReviewForm jobId={id} title={job.title} />
    </div>
  );
}
