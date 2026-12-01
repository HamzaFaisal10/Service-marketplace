import Link from "next/link";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { providerJobs } from "@/lib/pro-queries";
import { PageTitle, cx } from "@/components/ui";
import { fmtTime } from "@/lib/format";

export const metadata: Metadata = { title: "Calendar" };

const TONE: Record<string, string> = {
  paid: "bg-brand-100 text-brand",
  accepted: "bg-blue-100 text-blue-800",
  in_progress: "bg-amber-100 text-amber-800",
  disputed: "bg-red-100 text-red-800",
};

export default async function Calendar({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  const { user } = await requireProvider();
  const now = new Date();
  const [y, mo] = m && /^\d{4}-\d{2}$/.test(m) ? m.split("-").map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const first = new Date(Date.UTC(y!, mo! - 1, 1));
  const start = new Date(first.getTime() - ((first.getUTCDay() + 6) % 7) * 86400000);
  const days = Array.from({ length: 42 }, (_, i) => new Date(start.getTime() + i * 86400000));
  const jobs = (await providerJobs(user.id)).filter((r) => r.j.scheduledAt && !["cancelled", "refunded", "declined"].includes(r.j.status));
  const off = await db.select().from(schema.timeOff).where(eq(schema.timeOff.providerId, user.id));
  const av = await db.select().from(schema.availability).where(eq(schema.availability.providerId, user.id));
  const key = (d: Date) => d.toISOString().slice(0, 10);
  const londonKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const prev = new Date(Date.UTC(y!, mo! - 2, 1));
  const next = new Date(Date.UTC(y!, mo!, 1));
  const mk = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Calendar">
        <div className="flex items-center gap-2">
          <Link href={`/pro/calendar?m=${mk(prev)}`} aria-label="Previous month" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line-2 bg-white">
            ‹
          </Link>
          <b className="min-w-[150px] text-center text-lg">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</b>
          <Link href={`/pro/calendar?m=${mk(next)}`} aria-label="Next month" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line-2 bg-white">
            ›
          </Link>
          <Link href="/pro/availability" className="ml-2 rounded-xl border border-line-2 bg-white px-4 py-2.5 text-sm font-semibold">
            Hours and days off
          </Link>
        </div>
      </PageTitle>
      <div className="overflow-x-auto rounded-[18px] bg-white">
        <div className="grid min-w-[760px] grid-cols-7">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="border-b border-line px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-muted">
              {d}
            </div>
          ))}
          {days.map((d) => {
            const k = key(d);
            const inMonth = d.getUTCMonth() === mo! - 1;
            const isOff = off.some((o) => o.date === k);
            const works = av.some((a) => a.weekday === d.getUTCDay());
            const dayJobs = jobs.filter((r) => londonKey(r.j.scheduledAt!) === k);
            const today = k === londonKey(now);
            return (
              <div key={k} className={cx("min-h-[112px] border-b border-r border-mist p-2", !inMonth && "bg-[#FAFCFB] opacity-60", (isOff || !works) && "bg-[repeating-linear-gradient(135deg,#fff,#fff_6px,#F2F5F4_6px,#F2F5F4_12px)]")}>
                <div className="mb-1 flex items-center justify-between">
                  <span className={cx("flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold", today && "bg-brand text-white")}>{d.getUTCDate()}</span>
                  {isOff && <span className="text-[11px] font-semibold text-muted">Day off</span>}
                </div>
                <div className="flex flex-col gap-1">
                  {dayJobs.map(({ j }) => (
                    <Link key={j.id} href={`/pro/jobs/${j.id}`} className={cx("truncate rounded-md px-1.5 py-1 text-[12px] font-semibold", TONE[j.status] ?? "bg-mist text-muted")}>
                      {fmtTime(j.scheduledAt)} {j.title}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-muted">
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-brand-100" /> Paid, upcoming</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-amber-100" /> In progress</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-mist" /> Done</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-[repeating-linear-gradient(135deg,#fff,#fff_3px,#E1E9E5_3px,#E1E9E5_6px)]" /> Not working</span>
      </div>
    </div>
  );
}
