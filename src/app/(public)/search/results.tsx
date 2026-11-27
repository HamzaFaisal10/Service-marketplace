"use client";

import { useState } from "react";
import { ProRow, priceLabel, type CardPro } from "@/components/pro-card";
import { MapView } from "@/components/map";
import { cx } from "@/components/ui";

export function Results({
  items, center, radius, view, dateLabel, children,
}: { items: CardPro[] & { lat?: number | null; lng?: number | null }[]; center: [number, number]; radius: number; view: "list" | "map"; dateLabel?: string; children?: React.ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  const [mobileMap, setMobileMap] = useState(false);
  const pins = (items as (CardPro & { lat: number | null; lng: number | null })[])
    .filter((p) => p.lat != null && p.lng != null)
    .map((p) => ({
      id: p.userId,
      lat: p.lat!,
      lng: p.lng!,
      label: priceLabel(p),
      title: p.businessName,
      sub: `${p.ratingCount ? `★ ${p.ratingAvg.toFixed(1)} · ` : ""}${p.distance?.toFixed(1)} km · from ${priceLabel(p)}`,
      href: `/pros/${p.slug}`,
      featured: p.plan === "pro",
    }));
  const showMap = view === "map";
  return (
    <div className="flex min-h-[70vh] flex-wrap">
      <div className={cx("flex min-w-0 flex-col gap-4 px-5 pb-10 pt-6 sm:px-8 lg:pl-12", showMap ? "flex-[1_1_560px]" : "mx-auto w-full max-w-[980px]")}>
        {children}
        {showMap && (
          <button onClick={() => setMobileMap(!mobileMap)} className="self-start rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white lg:hidden">
            {mobileMap ? "Hide map" : "Show map"}
          </button>
        )}
        {mobileMap && (
          <div className="h-[320px] overflow-hidden rounded-2xl lg:hidden">
            <MapView center={center} radiusKm={radius} pins={pins} activeId={active} onHover={setActive} />
          </div>
        )}
        {items.map((p) => (
          <ProRow key={p.userId} p={p} active={active === p.userId} onHover={setActive} dateLabel={dateLabel} />
        ))}
      </div>
      {showMap && (
        <div className="relative hidden min-w-0 flex-[1_1_480px] lg:block">
          <div className="sticky top-[73px] h-[calc(100vh-73px)]">
            <MapView center={center} radiusKm={radius} pins={pins} activeId={active} onHover={setActive} />
          </div>
        </div>
      )}
    </div>
  );
}
