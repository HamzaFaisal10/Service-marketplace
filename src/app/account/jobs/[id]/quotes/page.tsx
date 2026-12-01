import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { CategoryIcon } from "@/components/icons";
import { Avatar, Empty, Pill, StatusPill, btn, cx } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { fmtDate, gbp, gbp2, jobRef, responseLabel, timeAgo } from "@/lib/format";
import { acceptQuoteAction } from "@/app/(customer)/actions";

export const metadata: Metadata = { title: "Compare quotes" };

export default async function QuotesPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sort?: string }> }) {
  const { id } = await params;
  const { sort = "price" } = await searchParams;
  const user = await requireUser("customer");
  const job = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, id) });
  if (!job || job.customerId !== user.id) notFound();
  const cat = await db.query.categories.findFirst({ where: eq(schema.categories.id, job.categoryId) });
  const qs = await db.select().from(schema.quotes).where(and(eq(schema.quotes.jobId, id), inArray(schema.quotes.status, ["pending", "accepted", "declined"])));
  const pros = qs.length ? await db.select().from(schema.providers).where(inArray(schema.providers.userId, qs.map((q) => q.providerId))) : [];
  const invited = await db.select({ n: schema.jobInvites.providerId }).from(schema.jobInvites).where(eq(schema.jobInvites.jobId, id));
  const rows = qs
    .map((q) => ({ q, p: pros.find((p) => p.userId === q.providerId)! }))
    .sort((a, b) => (sort === "rating" ? b.p.ratingAvg - a.p.ratingAvg : sort === "fastest" ? a.q.createdAt.getTime() - b.q.createdAt.getTime() : a.q.amount - b.q.amount));
  const pending = rows.filter((r) => r.q.status === "pending");
  const cheapestId = [...pending].sort((a, b) => a.q.amount - b.q.amount)[0]?.q.id;
  const bestValue = [...pending].sort((a, b) => b.p.ratingAvg / Math.sqrt(b.q.amount) - a.p.ratingAvg / Math.sqrt(a.q.amount))[0]?.q.id;
  const open = ["requested", "quoted"].includes(job.status);

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/account/jobs/${id}`} className="text-sm font-semibold text-brand">
        ← Job page
      </Link>
      <div className="flex flex-wrap items-center gap-5 rounded-[18px] bg-white px-6 py-5">
        <span className="flex h-[52px] w-[52px] items-center justify-center rounded-[14px] bg-brand-100 text-brand">{cat && <CategoryIcon icon={cat.icon} size={26} />}</span>
        <div className="flex min-w-[260px] flex-1 flex-col gap-1">
          <span className="text-[13px] text-muted">
            {jobRef(job.number)} · {cat?.name} · posted {timeAgo(job.createdAt)}
          </span>
          <h1 className="font-display text-[28px] font-bold">{job.title}</h1>
          <span className="text-sm text-muted">
            {job.postcode} · {job.preferredDate}
            {job.budgetMin ? ` · budget ${gbp(job.budgetMin)} – ${gbp(job.budgetMax)}` : ""}
          </span>
        </div>
        <div className="flex gap-6 text-sm">
          <span className="flex flex-col">
            <b className="font-display text-[26px]">{pending.length}</b>quotes
          </span>
          <span className="flex flex-col">
            <b className="font-display text-[26px]">{invited.length}</b>pros notified
          </span>
        </div>
        <StatusPill status={job.status} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">Compare quotes</h2>
        <div className="flex gap-1 rounded-xl bg-white p-1 text-sm font-semibold">
          {[
            ["price", "Lowest price"],
            ["rating", "Highest rated"],
            ["fastest", "First to reply"],
          ].map(([k, l]) => (
            <Link key={k} href={`?sort=${k}`} className={cx("rounded-lg px-3 py-2", sort === k ? "bg-ink text-white" : "text-ink")}>
              {l}
            </Link>
          ))}
        </div>
      </div>
      {!rows.length ? (
        <Empty title="No quotes yet" body={`${invited.length} verified pros near ${job.postcode} have been told about your job. Most quotes arrive within a few hours.`} />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(310px,1fr))] gap-[18px]">
          {rows.map(({ q, p }) => {
            const mins = Math.round((q.createdAt.getTime() - job.createdAt.getTime()) / 60000);
            const expired = q.validUntil < new Date();
            const featured = q.id === bestValue && pending.length > 1;
            return (
              <article key={q.id} className={cx("relative flex flex-col gap-4 rounded-[20px] bg-white p-6", featured ? "border-2 border-brand" : "border border-line", q.status === "declined" && "opacity-60")}>
                {featured && <span className="absolute -top-3 left-5 rounded-full bg-accent px-3 py-1 text-xs font-extrabold">Best value</span>}
                <Link href={`/pros/${p.slug}`} className="flex items-center gap-3">
                  <Avatar name={p.businessName} hue={p.hue} size={48} square />
                  <div className="flex flex-col">
                    <b className="text-[17px]">{p.businessName}</b>
                    <span className="text-[13px] text-muted">
                      {p.ratingCount ? <><b className="text-star">★ {p.ratingAvg.toFixed(1)}</b> ({p.ratingCount}) · </> : "New · "}✓ Verified{p.accreditation?.includes("Gas") ? " · Gas Safe" : ""}
                    </span>
                  </div>
                </Link>
                <div className="flex items-baseline gap-2">
                  <b className="font-display text-[40px] leading-none">{gbp2(q.amount).replace(".00", "")}</b>
                  {q.id === cheapestId && pending.length > 1 && <Pill tone="green">Lowest</Pill>}
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-muted">Can start</dt>
                  <dd className="font-semibold">{q.availableFrom ?? job.preferredDate}</dd>
                  <dt className="text-muted">Replied in</dt>
                  <dd className="font-semibold">{responseLabel(mins)}</dd>
                  <dt className="text-muted">Jobs done</dt>
                  <dd className="font-semibold">{p.jobsCompleted}</dd>
                  <dt className="text-muted">Valid until</dt>
                  <dd className={cx("font-semibold", expired && "text-red-700")}>{expired ? "Expired" : fmtDate(q.validUntil, "day")}</dd>
                </dl>
                {q.message && <p className="rounded-xl bg-mist p-3.5 text-sm leading-relaxed text-[#33443D]">&ldquo;{q.message}&rdquo;</p>}
                <div className="mt-auto flex gap-2">
                  {q.status === "accepted" ? (
                    <Pill tone="green" className="px-4 py-2.5 text-sm">Accepted</Pill>
                  ) : q.status === "declined" ? (
                    <Pill tone="grey" className="px-4 py-2.5 text-sm">Not chosen</Pill>
                  ) : open && !expired ? (
                    <form action={acceptQuoteAction} className="flex-1">
                      <input type="hidden" name="quoteId" value={q.id} />
                      <button className={btn({ variant: featured ? "primary" : "outline", className: "w-full" })}>Accept quote</button>
                    </form>
                  ) : null}
                  <Link href={`/pros/${p.slug}`} className={btn({ variant: "ghost" })}>
                    Profile
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="text-sm text-muted">When you accept a quote, the other pros are told the job is taken. You pay through Handly and the money is held until the job is done.</p>
    </div>
  );
}
