import Link from "next/link";
import type { Metadata } from "next";
import { requireProvider } from "@/lib/auth";
import { providerJobs } from "@/lib/pro-queries";
import { Avatar, Empty, PageTitle, StatusPill, cx } from "@/components/ui";
import { fmtDateTime, gbp2 } from "@/lib/format";
import type { JobStatus } from "@/db/schema";

export const metadata: Metadata = { title: "Jobs" };

const TABS: [string, string, JobStatus[]][] = [
  ["upcoming", "Upcoming", ["accepted", "paid", "in_progress", "disputed"]],
  ["done", "Completed", ["completed", "payout_released", "reviewed"]],
  ["closed", "Cancelled", ["cancelled", "refunded", "declined"]],
];

export default async function ProJobs({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "upcoming" } = await searchParams;
  const { user } = await requireProvider();
  const all = await providerJobs(user.id);
  const cur = TABS.find((t) => t[0] === tab) ?? TABS[0]!;
  const list = all.filter((r) => cur[2].includes(r.j.status));
  if (cur[0] === "upcoming") list.sort((a, b) => (a.j.scheduledAt?.getTime() ?? 0) - (b.j.scheduledAt?.getTime() ?? 0));
  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Jobs" />
      <div className="overflow-hidden rounded-[18px] bg-white">
        <div role="tablist" className="flex gap-1 border-b border-line px-3 pt-2">
          {TABS.map(([k, l, st]) => (
            <Link key={k} role="tab" aria-selected={k === cur[0]} href={`/pro/jobs?tab=${k}`} className={cx("px-3.5 py-3 text-[15px]", k === cur[0] ? "border-b-[3px] border-brand font-bold text-brand" : "font-semibold text-muted")}>
              {l} ({all.filter((r) => st.includes(r.j.status)).length})
            </Link>
          ))}
        </div>
        {list.length === 0 ? (
          <div className="p-6">
            <Empty title="No jobs here" />
          </div>
        ) : (
          list.map(({ j, customer, hue }) => (
            <Link key={j.id} href={`/pro/jobs/${j.id}`} className="flex flex-wrap items-center gap-4 border-b border-mist px-5 py-4 text-ink last:border-0 hover:bg-[#FAFCFB]">
              <Avatar name={customer} hue={hue} size={42} />
              <span className="flex min-w-[220px] flex-1 flex-col gap-0.5">
                <b>{j.title}</b>
                <span className="text-sm text-muted">
                  {customer} · {j.area} · {j.scheduledAt ? fmtDateTime(j.scheduledAt) : j.preferredDate}
                </span>
              </span>
              <b>{gbp2(j.amount)}</b>
              <StatusPill status={j.status} />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
