import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Avatar, Empty, PageTitle, StatusPill, btn, cx } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { fmtDateTime, gbp2, timeAgo } from "@/lib/format";
import type { JobStatus } from "@/db/schema";

export const metadata: Metadata = { title: "My jobs" };

const TABS: { key: string; label: string; statuses: JobStatus[] }[] = [
  { key: "active", label: "Active", statuses: ["accepted", "paid", "in_progress", "disputed"] },
  { key: "quotes", label: "Awaiting quotes", statuses: ["requested", "quoted"] },
  { key: "completed", label: "Completed", statuses: ["completed", "payout_released", "reviewed"] },
  { key: "cancelled", label: "Cancelled", statuses: ["cancelled", "refunded", "declined"] },
];

export default async function MyJobs({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "active" } = await searchParams;
  const user = await requireUser("customer");
  const all = await db
    .select({ j: schema.jobs, pro: schema.providers.businessName, hue: schema.providers.hue, quotes: sql<number>`(select count(*)::int from quotes q where q.job_id = ${schema.jobs.id} and q.status = 'pending')`, minQuote: sql<number | null>`(select min(amount)::int from quotes q where q.job_id = ${schema.jobs.id} and q.status = 'pending')` })
    .from(schema.jobs)
    .leftJoin(schema.providers, eq(schema.providers.userId, schema.jobs.providerId))
    .where(eq(schema.jobs.customerId, user.id))
    .orderBy(desc(schema.jobs.createdAt));
  const current = TABS.find((t) => t.key === tab) ?? TABS[0]!;
  const list = all.filter((r) => current.statuses.includes(r.j.status));
  const toReview = all.find((r) => r.j.status === "payout_released");
  const favs = await db
    .select({ p: schema.providers })
    .from(schema.favorites)
    .innerJoin(schema.providers, eq(schema.providers.userId, schema.favorites.providerId))
    .where(eq(schema.favorites.userId, user.id))
    .limit(3);
  const searches = await db.select().from(schema.savedSearches).where(eq(schema.savedSearches.userId, user.id)).limit(3);
  const ids = all.map((r) => r.j.id);
  const pays = ids.length ? await db.select().from(schema.payments).where(inArray(schema.payments.jobId, ids)) : [];
  const year = new Date().getFullYear();
  const spent = pays.filter((p) => p.createdAt.getFullYear() === year).reduce((s, p) => s + p.amount - p.refundedAmount, 0);
  const held = pays.filter((p) => p.status === "held").reduce((s, p) => s + p.amount, 0);

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="My jobs" eyebrow={`Hi ${user.name.split(" ")[0]}`}>
        <Link href="/post-job" className={btn()}>
          + Post a new job
        </Link>
      </PageTitle>
      {toReview && (
        <Link href={`/account/jobs/${toReview.j.id}/review`} className="flex flex-wrap items-center gap-3.5 rounded-2xl bg-accent-100 px-5 py-4 text-ink">
          <span className="text-2xl text-star">★</span>
          <span className="min-w-[240px] flex-1">
            <b>How did {toReview.pro} do?</b> Your {toReview.j.title.toLowerCase()} is complete.
          </span>
          <span className="rounded-[10px] bg-ink px-4 py-2.5 text-sm font-bold text-white">Leave a review</span>
        </Link>
      )}
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_600px] overflow-hidden rounded-[18px] bg-white">
          <div role="tablist" className="flex flex-wrap gap-1 border-b border-line px-3 pt-2">
            {TABS.map((t) => {
              const n = all.filter((r) => t.statuses.includes(r.j.status)).length;
              const on = t.key === current.key;
              return (
                <Link key={t.key} role="tab" aria-selected={on} href={`/account?tab=${t.key}`} className={cx("px-3.5 py-3 text-[15px]", on ? "border-b-[3px] border-brand font-bold text-brand" : "font-semibold text-muted")}>
                  {t.label} ({n})
                </Link>
              );
            })}
          </div>
          {list.length === 0 ? (
            <div className="p-6">
              <Empty title="Nothing here yet" body="Book a pro or post a job and it will show up here." action={<Link href="/search" className={btn()}>Find a pro</Link>} />
            </div>
          ) : (
            list.map(({ j, pro, hue, quotes, minQuote }) => (
              <Link
                key={j.id}
                href={["requested", "quoted"].includes(j.status) ? `/account/jobs/${j.id}/quotes` : `/account/jobs/${j.id}`}
                className="flex flex-wrap items-center gap-4 border-b border-mist px-5 py-[18px] text-ink last:border-0 hover:bg-[#FAFCFB]"
              >
                {pro ? (
                  <Avatar name={pro} hue={hue ?? 160} size={46} square />
                ) : (
                  <span className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-xl bg-blue-100 font-extrabold text-blue-800">{quotes}</span>
                )}
                <span className="flex min-w-[220px] flex-1 flex-col gap-0.5">
                  <b className="text-base">{j.title}</b>
                  <span className="text-sm text-muted">
                    {pro
                      ? `${pro} · ${j.scheduledAt ? fmtDateTime(j.scheduledAt) : j.preferredDate ?? ""}`
                      : quotes
                        ? `${quotes} quote${quotes === 1 ? "" : "s"} from ${gbp2(minQuote).replace(".00", "")} · posted ${timeAgo(j.createdAt)}`
                        : `Posted ${timeAgo(j.createdAt)} · waiting for quotes`}
                  </span>
                </span>
                <b>{j.amount != null ? gbp2(j.amount + j.serviceFee) : "—"}</b>
                <StatusPill status={j.status} />
              </Link>
            ))
          )}
        </div>
        <aside className="flex min-w-[280px] flex-[1_1_300px] flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-[18px] bg-white p-5">
            <div className="flex justify-between">
              <b>Saved pros</b>
              <Link href="/account/saved" className="text-sm font-semibold text-brand">
                All
              </Link>
            </div>
            {favs.length ? (
              favs.map(({ p }) => (
                <Link key={p.userId} href={`/pros/${p.slug}`} className="flex items-center gap-2.5 text-ink">
                  <Avatar name={p.businessName} hue={p.hue} size={38} square />
                  <span className="flex flex-col text-sm">
                    <b>{p.businessName}</b>
                    <span className="text-[13px] text-muted">{p.ratingCount ? `★ ${p.ratingAvg.toFixed(1)} · ` : ""}{p.area}</span>
                  </span>
                </Link>
              ))
            ) : (
              <span className="text-sm text-muted">Tap the heart on a pro&apos;s profile to save them here.</span>
            )}
          </div>
          <div className="flex flex-col gap-3 rounded-[18px] bg-white p-5">
            <b>Saved searches</b>
            {searches.length ? (
              searches.map((s) => (
                <Link key={s.id} href={`/search?${s.query}`} className="text-sm text-ink hover:text-brand">
                  {s.label}
                </Link>
              ))
            ) : (
              <span className="text-sm text-muted">Save a search to come back to it later.</span>
            )}
          </div>
          <div className="flex flex-col gap-2 rounded-[18px] bg-white p-5 text-sm">
            <b className="text-base">Payments</b>
            <span className="flex justify-between">
              <span className="text-muted">Spent in {year}</span>
              <b>{gbp2(spent)}</b>
            </span>
            <span className="flex justify-between">
              <span className="text-muted">Held right now</span>
              <b>{gbp2(held)}</b>
            </span>
            {user.creditPence > 0 && (
              <span className="flex justify-between text-green-700">
                <span>Handly credit</span>
                <b>{gbp2(user.creditPence)}</b>
              </span>
            )}
            <Link href="/account/payments" className="font-semibold text-brand">
              See all receipts
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
