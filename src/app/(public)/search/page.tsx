import Link from "next/link";
import type { Metadata } from "next";
import { Bookmark, Search } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Empty, btn, cx } from "@/components/ui";
import { searchProviders, type SearchParams } from "@/lib/queries";
import { currentUser } from "@/lib/auth";
import { fmtDate, proNoun } from "@/lib/format";
import { saveSearchAction } from "../actions";
import { Results } from "./results";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const q = await searchParams;
  return { title: q.category ? `${q.category.replace(/-/g, " ")} near ${q.postcode ?? "you"}` : "Find a local pro" };
}

const selectCls = "border-0 bg-transparent py-0.5 font-semibold outline-none";

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams & { view?: string; saved?: string }> }) {
  const q = await searchParams;
  const [res, user] = await Promise.all([searchProviders(q), currentUser()]);
  const view = q.view === "list" ? "list" : "map";
  const params = new URLSearchParams(Object.entries(q).filter(([k, v]) => v && !["page", "saved", "view"].includes(k)) as [string, string][]);
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(params);
    if (view === "list") p.set("view", "list");
    for (const [k, v] of Object.entries(patch)) (v ? p.set(k, v) : p.delete(k));
    return `/search?${p.toString()}`;
  };
  const chip = (on: boolean, label: string, link: string) => (
    <Link href={link} className={cx("rounded-full border px-3.5 py-2 text-sm", on ? "border-brand bg-brand-100 font-bold text-brand" : "border-line-2 bg-white font-semibold text-ink hover:bg-mist")}>
      {on ? "✓ " : ""}
      {label}
    </Link>
  );
  const dateLabel = q.date ? fmtDate(new Date(`${q.date}T12:00:00Z`), "day") : undefined;
  const nextDays = Array.from({ length: 3 }, (_, i) => {
    const d = new Date(Date.now() + (i + 1) * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const center: [number, number] = res.place ? [res.place.lat, res.place.lng] : [53.8196, -1.5768];

  return (
    <>
      <SiteHeader active="Find a pro" />
      <div className="flex flex-col gap-3.5 border-b border-line px-5 py-5 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center gap-2.5">
        <form action="/search" className="flex flex-wrap items-center gap-2.5">
          {view === "list" && <input type="hidden" name="view" value="list" />}
          <label className="flex min-w-[220px] flex-col rounded-xl border border-line-2 px-3.5 py-2">
            <span className="text-xs font-semibold text-muted">Service</span>
            <select name="category" defaultValue={q.category ?? ""} className={selectCls}>
              <option value="">All services</option>
              {res.cats.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex w-[140px] flex-col rounded-xl border border-line-2 px-3.5 py-2">
            <span className="text-xs font-semibold text-muted">Postcode</span>
            <input name="postcode" defaultValue={q.postcode ?? "LS6 2AB"} className={cx(selectCls, "uppercase")} />
          </label>
          <label className="flex w-[130px] flex-col rounded-xl border border-line-2 px-3.5 py-2">
            <span className="text-xs font-semibold text-muted">Within</span>
            <select name="radius" defaultValue={String(res.radius)} className={selectCls}>
              {[3, 5, 10, 15, 25].map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          </label>
          {["insured", "rating", "min", "max", "date", "sort"].map((k) =>
            q[k as keyof SearchParams] ? <input key={k} type="hidden" name={k} value={q[k as keyof SearchParams]} /> : null,
          )}
          <button className={btn({ size: "lg", className: "min-h-[54px]" })}>
            <Search size={18} aria-hidden="true" />
            Search
          </button>
        </form>
          <span className="flex-1" />
          {(!user || user.role === "customer") && (
            <form action={saveSearchAction}>
              <input type="hidden" name="query" value={params.toString()} />
              <input type="hidden" name="label" value={`${res.cat?.name ?? "All services"} near ${res.place?.postcode ?? "LS6"}, within ${res.radius} km`} />
              <button className={btn({ variant: "ghost" })}>
                <Bookmark size={16} aria-hidden="true" />
                {q.saved ? "Search saved" : "Save this search"}
              </button>
            </form>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {chip(q.insured === "1", "Insured", href({ insured: q.insured === "1" ? undefined : "1", page: undefined }))}
          {chip(q.rating === "4.5", "Rating 4.5+", href({ rating: q.rating === "4.5" ? undefined : "4.5", page: undefined }))}
          {chip(q.max === "30", "Up to £30", href({ max: q.max === "30" ? undefined : "30", min: undefined, page: undefined }))}
          {chip(q.max === "100", "Up to £100", href({ max: q.max === "100" ? undefined : "100", min: undefined, page: undefined }))}
          {nextDays.map((d) => chip(q.date === d, `Free ${fmtDate(new Date(`${d}T12:00:00Z`), "day")}`, href({ date: q.date === d ? undefined : d, page: undefined })))}
          <span className="flex-1" />
          <form action="/search" className="flex items-center gap-2 text-sm text-muted">
            {[...params.entries()].filter(([k]) => k !== "sort").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            {view === "list" && <input type="hidden" name="view" value="list" />}
            <label htmlFor="sort">Sort</label>
            <select id="sort" name="sort" defaultValue={q.sort ?? "best"} className="rounded-[10px] border border-line-2 bg-white px-2.5 py-2 font-semibold text-ink">
              <option value="best">Best match</option>
              <option value="rating">Highest rated</option>
              <option value="price">Lowest price</option>
              <option value="distance">Nearest</option>
            </select>
            <button className="rounded-[10px] border border-line-2 bg-white px-3 py-2 font-semibold text-ink">Apply</button>
          </form>
          <div className="flex overflow-hidden rounded-[10px] border border-line-2 text-sm font-semibold">
            <Link href={href({ view: "list" })} className={cx("px-3.5 py-2", view === "list" ? "bg-ink text-white" : "bg-white text-ink")}>
              List
            </Link>
            <Link href={(() => { const p = new URLSearchParams(params); return `/search?${p.toString()}`; })()} className={cx("px-3.5 py-2", view === "map" ? "bg-ink text-white" : "bg-white text-ink")}>
              List + map
            </Link>
          </div>
        </div>
      </div>
      <Results
        view={view}
        center={center}
        radius={res.radius}
        dateLabel={dateLabel}
        items={res.items.map((p) => ({
          userId: p.userId, slug: p.slug, businessName: p.businessName, bio: p.bio, area: p.area, hue: p.hue, plan: p.plan, insured: p.insured,
          ratingAvg: p.ratingAvg, ratingCount: p.ratingCount, jobsCompleted: p.jobsCompleted, responseMins: p.responseMins, gallery: p.gallery,
          distance: p.distance, fromPrice: p.fromPrice, fromUnit: p.fromUnit, availableOnDate: p.availableOnDate,
          catSlug: res.cat?.slug ?? res.cats.find((c) => p.categoryIds.includes(c.id))?.slug ?? "cleaning", lat: p.lat, lng: p.lng,
        }))}
      >
        <p className="text-[15px] text-muted">
          <b className="text-ink">
            {res.total} {proNoun(res.cat?.slug, res.total)}
          </b>{" "}
          cover {res.place?.postcode ?? "your area"} within {res.radius} km · every pro is ID-checked
        </p>
        {!res.total && (
          <Empty
            title="No pros match all of those filters"
            body="Try a bigger radius, remove a filter, or post your job and let local pros come to you."
            action={
              <Link href={`/post-job${res.cat ? `?category=${res.cat.slug}` : ""}`} className={btn()}>
                Post a job and get quotes
              </Link>
            }
          />
        )}
        {res.pages > 1 && (
          <nav aria-label="Pages" className="order-last flex justify-center gap-1.5 pt-2">
            {Array.from({ length: res.pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={href({ page: String(n) })} aria-current={n === res.page ? "page" : undefined} className={cx("flex h-10 w-10 items-center justify-center rounded-[10px] font-bold", n === res.page ? "bg-ink text-white" : "border border-line-2 text-ink")}>
                {n}
              </Link>
            ))}
          </nav>
        )}
      </Results>
      <SiteFooter />
    </>
  );
}
