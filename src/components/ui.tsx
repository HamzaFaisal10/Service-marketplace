import Link from "next/link";
import clsx from "clsx";
import { ShieldCheck, Star } from "lucide-react";
import { STATUS, initials } from "@/lib/format";
import type { JobStatus } from "@/db/schema";

export const cx = clsx;

export function Logo({ dark = false, href = "/" }: { dark?: boolean; href?: string }) {
  return (
    <Link href={href} className={cx("flex items-center gap-2.5", dark ? "text-white" : "text-ink")} aria-label="Handly home">
      <span className={cx("flex h-[34px] w-[34px] items-center justify-center rounded-[10px]", dark ? "bg-accent" : "bg-brand")}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={dark ? "#0B6E4F" : "#FFC93C"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11l9-7 9 7" />
          <path d="M5 10v10h14V10" />
          <path d="M10 20v-6h4v6" />
        </svg>
      </span>
      <span className="font-display text-[23px] font-extrabold">Handly</span>
    </Link>
  );
}

type BtnProps = {
  variant?: "primary" | "outline" | "ghost" | "dark" | "accent" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
};

export function btn({ variant = "primary", size = "md", className }: BtnProps = {}) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer text-center",
    size === "sm" && "min-h-10 px-3.5 text-sm",
    size === "md" && "min-h-11 px-5 text-[15px]",
    size === "lg" && "min-h-14 px-7 text-base",
    variant === "primary" && "bg-brand text-white hover:bg-brand-dark",
    variant === "outline" && "border-[1.5px] border-brand text-brand bg-white hover:bg-brand-50",
    variant === "ghost" && "border border-line-2 bg-white text-ink font-semibold hover:bg-mist",
    variant === "dark" && "bg-ink text-white hover:bg-ink-2",
    variant === "accent" && "bg-accent text-ink hover:brightness-95",
    variant === "danger" && "border-[1.5px] border-danger bg-white text-red-700 hover:bg-red-50",
    className,
  );
}

export function Button({ variant, size, className, ...rest }: BtnProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={btn({ variant, size, className })} {...rest} />;
}

export function LinkButton({ variant, size, className, href, children }: BtnProps & { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={btn({ variant, size, className })}>
      {children}
    </Link>
  );
}

const TONES = {
  blue: "bg-blue-100 text-blue-700",
  green: "bg-green-100 text-green-700",
  amber: "bg-amber-100 text-amber-700",
  red: "bg-red-100 text-red-700",
  grey: "bg-mist text-muted",
  brand: "bg-brand-100 text-brand",
  accent: "bg-accent text-ink",
  purple: "bg-violet-100 text-violet-700",
};

export function Pill({ tone = "grey", children, className }: { tone?: keyof typeof TONES; children: React.ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", TONES[tone], className)}>{children}</span>;
}

export function StatusPill({ status }: { status: JobStatus }) {
  const s = STATUS[status];
  return <Pill tone={s.tone}>{s.label}</Pill>;
}

export function VerifiedBadge({ small }: { small?: boolean }) {
  return (
    <Pill tone="brand" className={small ? "px-2 py-0.5" : ""}>
      <ShieldCheck size={13} strokeWidth={2.4} aria-hidden="true" /> Verified
    </Pill>
  );
}

export function Avatar({ name, hue = 160, size = 40, square = false, className }: { name: string; hue?: number; size?: number; square?: boolean; className?: string }) {
  return (
    <span
      className={cx("inline-flex flex-none items-center justify-center font-bold", square ? "rounded-xl" : "rounded-full", className)}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.34), background: `hsl(${hue} 70% 90%)`, color: `hsl(${hue} 55% 28%)` }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-0.5", className)} aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? "fill-[#F2B51D] text-[#F2B51D]" : "fill-line text-line"} aria-hidden="true" />
      ))}
    </span>
  );
}

export function Rating({ avg, count, className }: { avg: number; count: number; className?: string }) {
  if (!count) return <span className={cx("text-sm text-muted", className)}>New on Handly</span>;
  return (
    <span className={cx("text-sm text-muted", className)}>
      <b className="text-star">★ {avg.toFixed(1)}</b> ({count} review{count === 1 ? "" : "s"})
    </span>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cx("rounded-[18px] bg-white", className)}>{children}</div>;
}

export function PageTitle({ title, eyebrow, children }: { title: string; eyebrow?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        {eyebrow && <span className="text-muted">{eyebrow}</span>}
        <h1 className="font-display text-3xl font-bold sm:text-[34px]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
    </div>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx("flex flex-col gap-1.5 text-sm font-semibold", className)}>
      {label}
      {children}
      {hint && <span className="text-[13px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-[10px] border border-line-2 bg-white px-3.5 py-3 text-[15px] font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand-100";

export function Empty({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line-2 bg-white px-6 py-10 text-center">
      <b className="text-base">{title}</b>
      {body && <p className="max-w-md text-sm text-muted">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, tone, href }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "brand" | "danger" | "purple"; href?: string }) {
  const body = (
    <>
      <span className="text-[13px] text-muted">{label}</span>
      <b className="font-display text-[28px] leading-tight">{value}</b>
      {sub && <span className="text-[13px] text-muted">{sub}</span>}
    </>
  );
  const cls = cx(
    "flex flex-col gap-0.5 rounded-2xl bg-white p-[18px]",
    tone === "brand" && "border-2 border-brand",
    tone === "danger" && "border-2 border-danger",
    tone === "purple" && "border-2 border-violet-600",
  );
  return href ? (
    <Link href={href} className={cx(cls, "hover:shadow-md")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
