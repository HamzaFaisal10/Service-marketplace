import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { Heart, ShieldCheck } from "lucide-react";
import { db, schema } from "@/db";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { CategoryArt, Photo } from "@/components/art";
import { Avatar, Pill, Stars, btn, cx } from "@/components/ui";
import { MapView } from "@/components/map";
import { getProviderPublic } from "@/lib/queries";
import { currentUser } from "@/lib/auth";
import { fmtDate, gbp, hoursSummary, responseLabel, unitLabel } from "@/lib/format";
import { toggleFavoriteAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = await getProviderPublic(slug);
  return { title: d ? `${d.p.businessName} · ${d.p.area}` : "Pro not found", description: d?.p.bio.slice(0, 150) };
}


export default async function ProviderPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ reviews?: string }> }) {
  const { slug } = await params;
  const { reviews: showAll } = await searchParams;
  const [d, user] = await Promise.all([getProviderPublic(slug), currentUser()]);
  if (!d) notFound();
  const { p, services, cats, reviews, availability } = d;
  const isOwner = user?.id === p.userId;
  if (p.verificationStatus !== "approved" && !isOwner && user?.role !== "admin") notFound();
  const fav = user?.role === "customer" ? await db.query.favorites.findFirst({ where: and(eq(schema.favorites.userId, user.id), eq(schema.favorites.providerId, p.userId)) }) : null;

  const catSlug = cats[0]?.slug ?? "cleaning";
  const priced = services.filter((s) => s.unit !== "quote");
  const cheapest = [...priced].sort((a, b) => a.priceFrom - b.priceFrom)[0];
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.r.rating === n).length }));
  const avg = (k: "quality" | "punctuality" | "value") => (reviews.length ? reviews.reduce((a, r) => a + r.r[k], 0) / reviews.length : 0);
  const shown = showAll ? reviews : reviews.slice(0, 4);
  const gallery = p.gallery.length ? p.gallery : ["art:a", "art:bb", "art:ccc", "art:dddd", "art:eeeee"];
  const back = `/pros/${p.slug}`;

  return (
    <>
      <SiteHeader active="Find a pro" />
      {isOwner && p.verificationStatus !== "approved" && (
        <div className="bg-amber-100 px-5 py-3 text-center text-sm font-semibold text-amber-800">
          This is a preview of your public profile. Customers will see it once Handly approves your verification.
        </div>
      )}
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-5 pb-16 pt-5 sm:px-12">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <Link href={`/search?category=${catSlug}&postcode=${encodeURIComponent(p.basePostcode ?? "")}`} className="text-brand">
            {cats[0]?.name ?? "Pros"} in {p.city}
          </Link>{" "}
          / {p.businessName}
        </nav>
        <div className="grid h-[260px] grid-cols-2 grid-rows-2 gap-2.5 overflow-hidden rounded-[20px] sm:h-[350px] sm:grid-cols-[2fr_1fr_1fr]">
          {gallery.slice(0, 5).map((g, i) => (
            <div key={i} className={cx("relative overflow-hidden", i === 0 && "row-span-2", i > 2 && "hidden sm:block")}>
              {g.startsWith("art:") ? <CategoryArt slug={catSlug} hue={p.hue + i * 18} variant={i} label={`${p.businessName} photo ${i + 1}`} /> : <Photo src={g} alt={`${p.businessName} photo ${i + 1}`} />}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-start gap-10">
          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-9">
            <div className="flex items-center gap-[18px]">
              <span className="flex h-[84px] w-[84px] flex-none items-center justify-center rounded-[20px] bg-brand font-display text-3xl font-extrabold text-accent">{p.businessName.slice(0, 2).toUpperCase()}</span>
              <div className="flex flex-col gap-2">
                <h1 className="font-display text-[32px] font-extrabold leading-tight sm:text-[38px]">{p.businessName}</h1>
                <div className="flex flex-wrap gap-2">
                  {p.verificationStatus === "approved" && (
                    <Pill tone="brand" className="py-1.5">
                      <ShieldCheck size={13} aria-hidden="true" /> Verified business
                    </Pill>
                  )}
                  {p.insured && <Pill tone="blue" className="py-1.5">Public liability insured</Pill>}
                  {p.accreditation && <Pill tone="grey" className="py-1.5">{p.accreditation}</Pill>}
                  {p.plan === "pro" && <Pill tone="accent" className="py-1.5">Pro member</Pill>}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [reviews.length ? `★ ${p.ratingAvg.toFixed(1)}` : "New", `${p.ratingCount} reviews`],
                [String(p.jobsCompleted), "jobs completed"],
                [p.responseMins != null ? responseLabel(p.responseMins) : "—", "average reply"],
                [`${p.serviceRadiusKm} km`, "service radius"],
              ].map(([v, l]) => (
                <div key={l} className="flex flex-col gap-0.5 rounded-2xl bg-mist p-4">
                  <b className="font-display text-[26px]">{v}</b>
                  <span className="text-[13px] text-muted">{l}</span>
                </div>
              ))}
            </div>
            <section className="flex flex-col gap-2.5">
              <h2 className="font-display text-2xl font-bold">About</h2>
              <p className="text-base leading-relaxed text-[#33443D]">{p.bio}</p>
              <p className="text-sm text-muted">
                {p.businessType} · trading for {p.yearsTrading} year{p.yearsTrading === 1 ? "" : "s"} · on Handly since {fmtDate(p.createdAt, "long")}
              </p>
            </section>

            <section className="flex flex-col gap-3.5">
              <h2 className="font-display text-2xl font-bold">Services and prices</h2>
              <div className="flex flex-col rounded-2xl border border-line">
                {services.map((s, i) => (
                  <div key={s.id} className={cx("flex flex-wrap items-center gap-4 px-5 py-[18px]", i > 0 && "border-t border-line")}>
                    <div className="flex min-w-[220px] flex-1 flex-col gap-0.5">
                      <b className="text-base">{s.title}</b>
                      <span className="text-sm text-muted">
                        {s.description}
                        {s.unit === "hour" && s.minimum > 1 ? ` Minimum ${s.minimum} hours.` : ""}
                      </span>
                    </div>
                    <b className="text-[17px]">{s.unit === "quote" ? "Quote" : `${s.options.tiers?.length ? "from " : ""}${gbp(s.priceFrom)}${unitLabel(s.unit)}`}</b>
                    {s.unit === "quote" ? (
                      <Link href={`/post-job?category=${cats.find((c) => c.id === s.categoryId)?.slug ?? catSlug}&pro=${p.slug}`} className={btn({ variant: "outline", size: "sm" })}>
                        Request
                      </Link>
                    ) : (
                      <Link href={`/book/${s.id}`} className={btn({ size: "sm" })}>
                        Book
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section id="reviews" className="flex flex-col gap-3.5">
              <h2 className="font-display text-2xl font-bold">Reviews</h2>
              {reviews.length ? (
                <>
                  <div className="flex flex-wrap gap-7 rounded-2xl bg-mist p-5">
                    <div className="flex flex-col gap-1">
                      <b className="font-display text-5xl leading-none">{p.ratingAvg.toFixed(1)}</b>
                      <Stars value={p.ratingAvg} size={18} />
                      <span className="text-[13px] text-muted">{reviews.length} reviews</span>
                    </div>
                    <div className="flex min-w-[200px] flex-1 flex-col gap-1.5 text-[13px]">
                      {dist.map((x) => (
                        <div key={x.n} className="flex items-center gap-2">
                          <span className="w-3">{x.n}</span>
                          <span className="h-2 flex-1 rounded-full bg-line-2">
                            <span className="block h-2 rounded-full bg-accent" style={{ width: `${(x.c / reviews.length) * 100}%` }} />
                          </span>
                          <span className="w-7 text-right">{x.c}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex min-w-[180px] flex-col gap-2 text-sm">
                      {(["quality", "punctuality", "value"] as const).map((k) => (
                        <span key={k} className="flex justify-between gap-5 capitalize">
                          {k}
                          <b>{avg(k).toFixed(1)}</b>
                        </span>
                      ))}
                    </div>
                  </div>
                  {shown.map(({ r, name, hue, title, area }) => (
                    <article key={r.id} className="flex flex-col gap-2.5 border-b border-line py-5 last:border-0">
                      <div className="flex items-center gap-3">
                        <Avatar name={name} hue={hue} size={40} />
                        <div className="flex flex-col">
                          <b>
                            {name.split(" ")[0]} {name.split(" ")[1]?.[0]}.
                          </b>
                          <span className="text-[13px] text-muted">
                            {title} · {area} · {fmtDate(r.createdAt, "long")}
                          </span>
                        </div>
                        <Stars value={r.rating} className="ml-auto" />
                      </div>
                      <p className="text-[15px] leading-relaxed text-[#33443D]">{r.text}</p>
                      <div className="flex gap-4 text-xs text-muted">
                        <span>Quality {r.quality}/5</span>
                        <span>Punctuality {r.punctuality}/5</span>
                        <span>Value {r.value}/5</span>
                      </div>
                      {r.providerReply && (
                        <div className="ml-0 rounded-xl bg-mist px-3.5 py-3 text-sm leading-relaxed sm:ml-[52px]">
                          <b>Reply from {p.businessName}</b> · {r.providerReply}
                        </div>
                      )}
                    </article>
                  ))}
                  {!showAll && reviews.length > 4 && (
                    <Link href={`${back}?reviews=all#reviews`} className="font-bold text-brand">
                      Show all {reviews.length} reviews
                    </Link>
                  )}
                </>
              ) : (
                <p className="text-muted">No reviews yet. Reviews can only be left after a completed job on Handly.</p>
              )}
            </section>
          </div>

          <aside className="flex min-w-[300px] flex-[1_1_340px] flex-col gap-4 lg:sticky lg:top-24">
            <div className="flex flex-col gap-4 rounded-[20px] border border-line p-6 shadow-[0_14px_34px_rgba(16,32,26,.08)]">
              {cheapest && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm text-muted">from</span>
                  <b className="font-display text-[32px]">
                    {gbp(cheapest.priceFrom)}
                    {unitLabel(cheapest.unit)}
                  </b>
                </div>
              )}
              {priced.length > 0 && (
                <form action={`/book/${priced[0]!.id}`} className="flex flex-col gap-3">
                  <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted">
                    Service
                    <select name="go" className="rounded-[10px] border border-line-2 bg-white p-3 font-semibold text-ink" defaultValue={priced[0]!.id}>
                      {priced.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className={btn({ size: "lg" })}>Book now</button>
                </form>
              )}
              <Link href={`/post-job?category=${catSlug}&pro=${p.slug}`} className={btn({ variant: "outline" })}>
                Request a quote
              </Link>
              {(!user || user.role === "customer") && (
                <form action={toggleFavoriteAction}>
                  <input type="hidden" name="providerId" value={p.userId} />
                  <input type="hidden" name="back" value={back} />
                  <button className="flex w-full items-center justify-center gap-2 py-1.5 font-semibold text-ink">
                    <Heart size={17} className={fav ? "fill-red-500 text-red-500" : ""} aria-hidden="true" />
                    {fav ? "Saved to your pros" : "Save this pro"}
                  </button>
                </form>
              )}
              <div className="flex items-start gap-2.5 rounded-xl bg-mist p-3 text-[13px] leading-snug text-[#33443D]">
                <ShieldCheck size={18} className="flex-none text-brand" aria-hidden="true" />
                Your payment is held by Handly and only released to the pro when you mark the job complete.
              </div>
            </div>
            <div className="overflow-hidden rounded-[20px] border border-line">
              <div className="h-[200px]">
                {p.lat != null && p.lng != null && <MapView center={[p.lat, p.lng]} radiusKm={p.serviceRadiusKm} pins={[]} interactive={false} />}
              </div>
              <div className="flex flex-col gap-1 px-4 py-3.5 text-sm">
                <b>
                  Covers {p.serviceRadiusKm} km from {p.area}
                </b>
                <span className="text-muted">
                  {availability.length ? hoursSummary(availability) : "Hours not set yet"}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
