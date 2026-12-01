import Link from "next/link";
import type { Metadata } from "next";
import { requireProvider } from "@/lib/auth";
import { heldForProvider, payoutSummary, providerJobs, providerRequests, weeklyEarnings } from "@/lib/pro-queries";
import { BarChart } from "@/components/bar-chart";
import { PageTitle, Pill, Stat, StatusPill, btn, cx } from "@/components/ui";
import { fmtDate, fmtTime, gbp, gbp2, responseLabel, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

export default async function ProDashboard({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const { submitted } = await searchParams;
  const { user, provider } = await requireProvider();
  const [reqs, jobs, weeks, pay, held] = await Promise.all([providerRequests(user.id), providerJobs(user.id), weeklyEarnings(user.id), payoutSummary(user.id), heldForProvider(user.id)]);
  const open = reqs.filter((r) => ["requested", "quoted"].includes(r.j.status) && !r.myQuote);
  const now = new Date();
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart.getTime() + 86400000);
  const weekEnd = new Date(dayStart.getTime() + 7 * 86400000);
  const active = jobs.filter((r) => ["paid", "in_progress", "accepted"].includes(r.j.status));
  const today = active.filter((r) => r.j.scheduledAt && r.j.scheduledAt >= dayStart && r.j.scheduledAt < dayEnd);
  const upcoming = active.filter((r) => r.j.scheduledAt && r.j.scheduledAt >= dayEnd && r.j.scheduledAt < weekEnd);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const earnedMonth = pay.all.filter((p) => p.createdAt >= monthStart).reduce((s, p) => s + p.amount, 0);
  const expiring = open.filter((r) => Date.now() - r.j.createdAt.getTime() > 20 * 3600_000).length;
  const status = provider.verificationStatus;

  return (
    <div className="flex flex-col gap-5">
      {submitted && <p className="rounded-2xl bg-green-50 px-5 py-4 font-semibold text-green-800">Thanks! Your documents are with our team. Most pros are approved within 1 working day.</p>}
      {status !== "approved" && (
        <div className={cx("flex flex-wrap items-center gap-4 rounded-2xl px-5 py-4", status === "rejected" ? "bg-red-50" : "bg-amber-50")}>
          <div className="flex min-w-[260px] flex-1 flex-col gap-1">
            <b>{status === "pending" ? "Verification in progress" : status === "rejected" ? "We need a few changes before approving you" : "Finish setting up to start getting jobs"}</b>
            <span className="text-sm text-muted">
              {status === "pending"
                ? "You'll appear in search with the Verified badge once we've checked your documents."
                : status === "rejected"
                  ? provider.rejectionNote
                  : `Step ${Math.min(provider.onboardingStep, 5)} of 5. It takes about 10 minutes.`}
            </span>
          </div>
          {status !== "pending" && (
            <Link href="/pro/onboarding" className={btn()}>
              {status === "rejected" ? "Update documents" : "Continue setup"}
            </Link>
          )}
        </div>
      )}
      <PageTitle title={`Hello, ${user.name.split(" ")[0]}`} eyebrow={now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" })}>
        <span className="flex items-center gap-2">
          {status === "approved" && <Pill tone="brand" className="py-2">✓ Verified · {provider.plan === "pro" ? "Pro plan" : "Basic plan"}</Pill>}
          <Link href={`/pros/${provider.slug}`} className={btn({ variant: "ghost" })}>
            View public profile
          </Link>
        </span>
      </PageTitle>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        <Stat label="New requests" value={open.length} sub={expiring ? <span className="font-bold text-brand">{expiring} posted over 20 h ago →</span> : "Quote fast to win more jobs"} tone="brand" href="/pro/requests" />
        <Stat label="Jobs in the next 7 days" value={today.length + upcoming.length} sub={`${today.length} today`} href="/pro/calendar" />
        <Stat label={`Earned in ${now.toLocaleDateString("en-GB", { month: "long" })}`} value={gbp(earnedMonth)} sub="after commission" href="/pro/earnings" />
        <Stat label="Rating" value={provider.ratingCount ? `★ ${provider.ratingAvg.toFixed(1)}` : "New"} sub={`${provider.ratingCount} reviews · replies in ${responseLabel(provider.responseMins)}`} href="/pro/reviews" />
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <section className="flex min-w-0 flex-[1_1_420px] flex-col gap-3 rounded-[18px] bg-white p-[22px]">
          <div className="flex justify-between">
            <h2 className="text-lg font-bold">Today</h2>
            <Link href="/pro/calendar" className="text-sm font-semibold text-brand">
              Open calendar
            </Link>
          </div>
          {today.length === 0 && <p className="text-sm text-muted">No jobs booked today.{upcoming[0] ? ` Next: ${upcoming[0].j.title}, ${fmtDate(upcoming[0].j.scheduledAt, "day")}.` : ""}</p>}
          {today.map(({ j, customer }) => (
            <Link key={j.id} href={`/pro/jobs/${j.id}`} className={cx("flex flex-wrap items-center gap-3.5 rounded-2xl p-3.5 text-ink", j.status === "in_progress" ? "bg-amber-50" : "border border-line")}>
              <b className="w-14">{fmtTime(j.scheduledAt)}</b>
              <span className="flex min-w-[180px] flex-1 flex-col gap-0.5">
                <b>
                  {j.title} · {customer.split(" ")[0]} {customer.split(" ")[1]?.[0]}.
                </b>
                <span className="text-[13px] text-muted">
                  {j.address || j.area}, {j.postcode} · {gbp(j.amount)}
                </span>
              </span>
              <StatusPill status={j.status} />
            </Link>
          ))}
          <h2 className="mt-2 text-lg font-bold">New requests near you</h2>
          {open.length === 0 && <p className="text-sm text-muted">No new requests right now. We&apos;ll notify you as soon as one matches your area.</p>}
          {open.slice(0, 4).map(({ j }) => (
            <Link key={j.id} href={`/pro/requests?job=${j.id}`} className="flex items-center gap-3.5 rounded-2xl border border-line p-3.5 text-ink hover:border-brand">
              <span className="flex flex-1 flex-col gap-0.5">
                <b>{j.title}</b>
                <span className="text-[13px] text-muted">
                  {j.area} · {j.budgetMin ? `budget ${gbp(j.budgetMin)} – ${gbp(j.budgetMax)}` : "no budget set"}
                </span>
              </span>
              <span className="text-[13px] text-muted">{timeAgo(j.createdAt)}</span>
            </Link>
          ))}
        </section>
        <section className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5 rounded-[18px] bg-white p-[22px]">
          <div className="flex justify-between">
            <h2 className="text-lg font-bold">Earnings, last 8 weeks</h2>
            <Link href="/pro/earnings" className="text-sm font-semibold text-brand">
              Details
            </Link>
          </div>
          <BarChart data={weeks.map((w) => ({ label: fmtDate(w.week), value: w.amount }))} format={(v) => gbp(v)} label="Weekly earnings after commission" />
          <div className="flex justify-between rounded-xl bg-mist px-3.5 py-3 text-sm">
            <span>{pay.next ? `Next payout · ${fmtDate(pay.next, "day")}` : "No payout scheduled"}</span>
            <b>{gbp2(pay.nextAmount)}</b>
          </div>
          <div className="flex justify-between px-1 text-sm text-muted">
            <span>Held for jobs in progress</span>
            <b className="text-ink">{gbp2(held)}</b>
          </div>
        </section>
      </div>
    </div>
  );
}
