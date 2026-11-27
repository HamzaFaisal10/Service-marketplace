"use client";

import Link from "next/link";
import { CategoryArt, Photo } from "./art";
import { Pill, VerifiedBadge, cx } from "./ui";
import { gbp, responseLabel, unitLabel } from "@/lib/format";

export type CardPro = {
  userId: string;
  slug: string;
  businessName: string;
  bio: string;
  area: string | null;
  hue: number;
  plan: "basic" | "pro";
  insured: boolean;
  ratingAvg: number;
  ratingCount: number;
  jobsCompleted: number;
  responseMins: number | null;
  gallery: string[];
  distance?: number;
  fromPrice: number | null;
  fromUnit: string | null;
  availableOnDate?: boolean | null;
  catSlug: string;
};

export function priceLabel(p: { fromPrice: number | null; fromUnit: string | null }) {
  if (p.fromPrice == null) return "Quote";
  return `${gbp(p.fromPrice)}${unitLabel(p.fromUnit ?? "")}`;
}

export function ProRow({ p, active, onHover, dateLabel }: { p: CardPro; active?: boolean; onHover?: (id: string | null) => void; dateLabel?: string }) {
  return (
    <Link
      href={`/pros/${p.slug}`}
      onMouseEnter={() => onHover?.(p.userId)}
      onMouseLeave={() => onHover?.(null)}
      className={cx(
        "flex flex-col gap-4 rounded-[18px] border bg-white p-4 text-ink transition-shadow sm:flex-row",
        active ? "border-[1.5px] border-brand shadow-[0_6px_20px_rgba(11,110,79,.12)]" : "border-line hover:shadow-md",
      )}
    >
      <div className="h-[150px] w-full flex-none overflow-hidden rounded-xl sm:h-[130px] sm:w-[150px]">
        {p.gallery[0] ? <Photo src={p.gallery[0]} alt={`${p.businessName} work`} /> : <CategoryArt slug={p.catSlug} hue={p.hue} variant={p.slug.length} label={`${p.businessName}`} />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <b className="text-lg">{p.businessName}</b>
          <VerifiedBadge small />
          {p.insured && <Pill tone="blue" className="px-2 py-0.5">Insured</Pill>}
          {p.plan === "pro" && <Pill tone="accent" className="px-2 py-0.5">Featured</Pill>}
        </div>
        <span className="text-sm text-muted">
          {p.ratingCount ? (
            <>
              <b className="text-star">★ {p.ratingAvg.toFixed(1)}</b> ({p.ratingCount} reviews)
            </>
          ) : (
            "New on Handly"
          )}{" "}
          · {p.area}
          {p.distance != null && ` · ${p.distance.toFixed(1)} km away`}
        </span>
        <span className="line-clamp-2 text-sm leading-relaxed text-[#33443D]">{p.bio}</span>
        <div className="mt-auto flex flex-wrap gap-4 text-[13px] text-muted">
          <span>{p.jobsCompleted} jobs done</span>
          <span>{p.responseMins != null ? `Replies in ~${responseLabel(p.responseMins)}` : "New on Handly"}</span>
          {p.availableOnDate && <span className="font-semibold text-green-700">Free {dateLabel}</span>}
        </div>
      </div>
      <div className="flex flex-none flex-row items-end justify-between gap-2 sm:flex-col">
        <span className="flex flex-col sm:items-end">
          <span className="text-xs text-muted">from</span>
          <b className="font-display text-2xl">{priceLabel(p)}</b>
        </span>
        <span className={cx("rounded-[10px] px-4 py-2.5 text-sm font-bold", active ? "bg-brand text-white" : "border-[1.5px] border-brand text-brand")}>View &amp; book</span>
      </div>
    </Link>
  );
}

export function ProTile({ p }: { p: CardPro }) {
  return (
    <Link href={`/pros/${p.slug}`} className="flex flex-col overflow-hidden rounded-[18px] border border-line text-ink transition-shadow hover:shadow-md">
      <div className="h-[150px]">{p.gallery[0] ? <Photo src={p.gallery[0]} alt="" /> : <CategoryArt slug={p.catSlug} hue={p.hue} variant={p.slug.length} label={p.businessName} />}</div>
      <div className="flex flex-col gap-2 p-[18px]">
        <div className="flex items-center justify-between gap-2">
          <b className="truncate text-[17px]">{p.businessName}</b>
          {p.plan === "pro" ? <Pill tone="accent">Featured</Pill> : <VerifiedBadge small />}
        </div>
        <span className="text-sm text-muted">
          {p.ratingCount ? (
            <>
              <b className="text-star">★ {p.ratingAvg.toFixed(1)}</b> ({p.ratingCount})
            </>
          ) : (
            "New"
          )}{" "}
          · {p.area}
          {p.distance != null && ` · ${p.distance.toFixed(1)} km`}
        </span>
        <b className="text-[15px]">From {priceLabel(p)}</b>
      </div>
    </Link>
  );
}
