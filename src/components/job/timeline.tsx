import type { Job } from "@/db/schema";
import { fmtDateTime, gbp2 } from "@/lib/format";
import { cx } from "../ui";

type Step = { key: string; label: string; done: boolean; current: boolean; detail: string; tone?: "amber" | "red" };

export function buildSteps(job: Job, extra: { quoteCount: number; firstQuoteMins?: number | null; proFirst?: string; paidTotal: number; payout?: number | null; reviewed: boolean; dispute?: { createdAt: Date; status: string } | null; refunded?: number }): Step[] {
  const s = job.status;
  const order = ["requested", "quoted", "accepted", "paid", "in_progress", "completed", "payout_released", "reviewed"];
  const effective = s === "disputed" ? job.statusBeforeDispute ?? "in_progress" : s;
  const idx = order.indexOf(effective);
  const reached = (k: string) => idx >= order.indexOf(k);
  const steps: Step[] = [];
  if (job.type === "quote") {
    steps.push({ key: "requested", label: "Requested", done: true, current: false, detail: `Job posted · ${fmtDateTime(job.createdAt)}` });
    steps.push({
      key: "quoted",
      label: "Quoted",
      done: reached("quoted") && extra.quoteCount > 0,
      current: effective === "quoted" || (effective === "requested"),
      detail: extra.quoteCount ? `${extra.quoteCount} quote${extra.quoteCount === 1 ? "" : "s"}${extra.firstQuoteMins != null ? ` · first after ${extra.firstQuoteMins < 60 ? `${extra.firstQuoteMins} min` : `${Math.round(extra.firstQuoteMins / 60)} h`}` : ""}` : "Waiting for pros to quote",
    });
  } else {
    steps.push({ key: "requested", label: "Booked", done: true, current: false, detail: `Instant booking · ${fmtDateTime(job.createdAt)}` });
  }
  steps.push({ key: "accepted", label: "Accepted", done: reached("accepted"), current: effective === "accepted", detail: job.acceptedAt ? `${job.type === "quote" ? `${gbp2(job.amount)} quote accepted` : "Slot reserved"} · ${fmtDateTime(job.acceptedAt)}` : "Accept a quote to continue" });
  steps.push({ key: "paid", label: "Paid (held)", done: reached("paid"), current: effective === "paid", detail: job.paidAt ? `${gbp2(extra.paidTotal)} held by Handly${job.payMode === "deposit" ? " (deposit)" : ""}` : "Pay to confirm the booking" });
  steps.push({ key: "in_progress", label: "In progress", done: reached("completed") || !!job.providerFinishedAt, current: effective === "in_progress" && !job.providerFinishedAt, tone: "amber", detail: job.startedAt ? `${extra.proFirst ?? "The pro"} started · ${fmtDateTime(job.startedAt)}${job.providerFinishedAt ? ` · finished ${fmtDateTime(job.providerFinishedAt)}` : ""}` : job.scheduledAt ? `Booked for ${fmtDateTime(job.scheduledAt)}` : "Date to be agreed" });
  if (extra.dispute) steps.push({ key: "disputed", label: extra.dispute.status === "open" ? "Disputed" : "Dispute resolved", done: extra.dispute.status !== "open", current: extra.dispute.status === "open", tone: "red", detail: `Opened ${fmtDateTime(extra.dispute.createdAt)}${extra.refunded ? ` · ${gbp2(extra.refunded)} refunded` : ""}` });
  steps.push({ key: "completed", label: "Completed", done: reached("completed"), current: effective === "in_progress" && !!job.providerFinishedAt, detail: job.completedAt ? `Confirmed · ${fmtDateTime(job.completedAt)}` : "You confirm the work is done" });
  steps.push({ key: "payout_released", label: "Payout released", done: reached("payout_released"), current: false, detail: extra.payout != null ? `${gbp2(extra.payout)} to the pro after commission` : "Money goes to the pro after you confirm" });
  steps.push({ key: "reviewed", label: "Reviewed", done: extra.reviewed, current: effective === "payout_released", detail: extra.reviewed ? "Thanks for your review" : "Rate quality, punctuality and value" });
  if (s === "cancelled" || s === "refunded" || s === "declined") {
    return [...steps.filter((x) => x.done), { key: s, label: s === "cancelled" ? "Cancelled" : s === "refunded" ? "Refunded" : "Declined", done: true, current: true, tone: "red", detail: job.cancelledAt ? fmtDateTime(job.cancelledAt) : "" }];
  }
  return steps;
}

export function Timeline({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((st, i) => {
        const last = i === steps.length - 1;
        const dot = st.done && !st.current
          ? "bg-done text-white"
          : st.current
            ? st.tone === "red"
              ? "bg-danger ring-[5px] ring-red-100"
              : st.tone === "amber" || st.key === "completed"
                ? "bg-progress ring-[5px] ring-amber-100"
                : "bg-quoted ring-[5px] ring-blue-100"
            : "border-2 border-line-2 bg-white";
        const line = st.done && !st.current ? "bg-done" : "bg-line-2";
        return (
          <li key={st.key} className="flex gap-3.5">
            <span className="flex flex-col items-center">
              <span className={cx("flex h-6 w-6 flex-none items-center justify-center rounded-full text-[13px] font-extrabold", dot)}>{st.done && !st.current ? "✓" : ""}</span>
              {!last && <span className={cx("min-h-[26px] w-0.5 flex-1", line)} />}
            </span>
            <span className={cx("flex flex-col gap-0.5", !last && "pb-3.5", !st.done && !st.current && "text-subtle")}>
              <b className={cx("text-[15px]", st.current && st.tone === "red" && "text-red-700", st.current && st.tone !== "red" && st.key !== "quoted" && st.key !== "accepted" && st.key !== "paid" && "text-amber-700")}>{st.label}</b>
              <span className="text-[13px] text-muted">{st.detail}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
