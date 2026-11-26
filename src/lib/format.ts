import type { JobStatus } from "@/db/schema";

export function gbp(pence: number | null | undefined, opts: { whole?: boolean } = {}) {
  const v = (pence ?? 0) / 100;
  const whole = opts.whole ?? Number.isInteger(v);
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(v);
}

export function gbp2(pence: number | null | undefined) {
  return gbp(pence, { whole: false });
}

const tz = "Europe/London";

export function fmtDate(d: Date | string | null | undefined, style: "short" | "long" | "day" = "short") {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  if (style === "day")
    return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: tz });
  if (style === "long")
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: tz });
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: tz });
}

export function fmtTime(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz });
}

export function fmtDateTime(d: Date | string | null | undefined) {
  if (!d) return "";
  return `${fmtDate(d, "day")}, ${fmtTime(d)}`;
}

export function timeAgo(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  const s = Math.round((Date.now() - date.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return days === 1 ? "yesterday" : `${days} days ago`;
  return fmtDate(date, "long");
}

export function responseLabel(mins: number | null | undefined) {
  if (mins == null) return "New on Handly";
  if (mins < 60) return `${mins} min`;
  const h = Math.round(mins / 60);
  return `${h} hr`;
}

export function initials(name: string) {
  return name
    .replace(/&/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export const STATUS: Record<JobStatus, { label: string; tone: "blue" | "green" | "amber" | "red" | "grey" | "brand" }> = {
  requested: { label: "Requested", tone: "grey" },
  quoted: { label: "Quoted", tone: "blue" },
  accepted: { label: "Accepted", tone: "blue" },
  paid: { label: "Paid · held", tone: "brand" },
  in_progress: { label: "In progress", tone: "amber" },
  completed: { label: "Completed", tone: "green" },
  payout_released: { label: "Payout released", tone: "green" },
  reviewed: { label: "Reviewed", tone: "green" },
  declined: { label: "Declined", tone: "grey" },
  cancelled: { label: "Cancelled", tone: "grey" },
  disputed: { label: "Disputed", tone: "red" },
  refunded: { label: "Refunded", tone: "grey" },
};

export const LIFECYCLE: JobStatus[] = [
  "requested",
  "quoted",
  "accepted",
  "paid",
  "in_progress",
  "completed",
  "payout_released",
  "reviewed",
];

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function unitLabel(unit: string) {
  return unit === "hour" ? "/hr" : unit === "callout" ? " call-out" : unit === "fixed" ? "" : "";
}
