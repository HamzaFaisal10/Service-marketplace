import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { gbp2 } from "@/lib/format";
import { DisputeForm } from "./form";

export const metadata: Metadata = { title: "Open a dispute" };

export default async function DisputePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("customer");
  const job = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, id) });
  if (!job || job.customerId !== user.id) notFound();
  if (!["paid", "in_progress"].includes(job.status)) redirect(`/account/jobs/${id}`);
  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-5">
      <Link href={`/account/jobs/${id}`} className="text-sm font-semibold text-brand">
        ← Back to job
      </Link>
      <div className="flex flex-col gap-5 rounded-3xl bg-white p-6 sm:p-9">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl font-bold">Open a dispute</h1>
          <p className="leading-relaxed text-muted">
            The {gbp2((job.amount ?? 0) + job.serviceFee)} for <b className="text-ink">{job.title}</b> stays on hold while our team reviews what happened. We read the job chat and photos from both sides, then refund you in full or in part, or release the payment to the pro.
          </p>
        </div>
        <DisputeForm jobId={id} />
      </div>
    </div>
  );
}
