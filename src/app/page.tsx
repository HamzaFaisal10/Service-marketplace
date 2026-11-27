import Link from "next/link";
import { Search, ShieldCheck } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { CategoryArt } from "@/components/art";
import { CategoryIcon } from "@/components/icons";
import { ProTile } from "@/components/pro-card";
import { btn } from "@/components/ui";
import { categoryStats, getCategories, searchProviders } from "@/lib/queries";
import { currentUser } from "@/lib/auth";
import { gbp, unitLabel } from "@/lib/format";

export default async function Home() {
  const user = await currentUser();
  const postcode = user?.postcode ?? "LS6 2AB";
  const [cats, stats, top] = await Promise.all([getCategories(), categoryStats(), searchProviders({ postcode, radius: "15", sort: "rating" })]);
  const outward = postcode.split(" ")[0];
  const hero = top.items[0];

  return (
    <>
      <SiteHeader />
      <section className="bg-mist px-5 pb-16 pt-14 sm:px-12 lg:pt-[72px]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-12">
          <div className="flex min-w-0 flex-[1_1_520px] flex-col gap-6">
            <span className="flex items-center gap-1.5 self-start rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-brand">
              <ShieldCheck size={14} strokeWidth={2.4} aria-hidden="true" />
              Every pro is ID-checked before they appear
            </span>
            <h1 className="font-display text-[44px] font-extrabold leading-[1.02] tracking-tight sm:text-[64px]">
              Trusted local pros,
              <br />
              <span className="highlight">booked in minutes.</span>
            </h1>
            <p className="max-w-[560px] text-lg leading-relaxed text-[#3E4F48] sm:text-[19px]">
              Cleaners, plumbers, electricians and handymen near you. See real prices, book a time, and pay only when the job is done.
            </p>
            <form action="/search" className="flex max-w-[640px] flex-wrap gap-2 rounded-2xl bg-white p-2 shadow-[0_10px_30px_rgba(16,32,26,.08)]">
              <label className="flex min-w-[200px] flex-[1_1_220px] flex-col border-line px-3.5 py-2 sm:border-r">
                <span className="text-xs font-semibold text-muted">What do you need?</span>
                <select name="category" defaultValue="cleaning" className="border-0 bg-transparent py-1 text-base font-semibold outline-none">
                  {cats.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-[1_1_140px] flex-col px-3.5 py-2">
                <span className="text-xs font-semibold text-muted">Postcode</span>
                <input name="postcode" defaultValue={postcode} className="border-0 py-1 text-base font-semibold uppercase outline-none" />
              </label>
              <button className={btn({ size: "lg", className: "min-h-14 flex-[1_1_auto] sm:flex-none" })}>
                <Search size={18} aria-hidden="true" />
                Find pros
              </button>
            </form>
            <p className="text-[15px] text-[#3E4F48]">
              Not sure what it costs?{" "}
              <Link href="/post-job" className="font-bold text-brand">
                Post a job and get quotes →
              </Link>
            </p>
          </div>
          <div className="relative h-[420px] min-w-0 flex-[1_1_420px] sm:h-[460px]">
            <div className="absolute inset-[0_0_40px_40px] overflow-hidden rounded-3xl">
              <CategoryArt slug="electrical" hue={150} variant={1} label="Electrician at work" />
            </div>
            {hero && (
              <Link href={`/pros/${hero.slug}`} className="absolute bottom-0 left-0 flex w-[300px] items-center gap-3 rounded-2xl bg-white px-[18px] py-4 shadow-[0_14px_34px_rgba(16,32,26,.14)]">
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-accent-100 font-bold">{hero.businessName.slice(0, 2).toUpperCase()}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <b className="truncate text-[15px]">{hero.businessName}</b>
                  <span className="text-[13px] text-muted">
                    <span className="text-star">★ {hero.ratingAvg.toFixed(1)}</span> · {hero.jobsCompleted} jobs done
                  </span>
                </span>
              </Link>
            )}
            <div className="absolute right-4 top-5 flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-[13px] font-semibold shadow-[0_10px_24px_rgba(16,32,26,.12)]">
              <span className="h-2 w-2 rounded-full bg-done" />
              Money held until the job is done
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-12">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-7">
          <h2 className="font-display text-[32px] font-bold sm:text-4xl">Popular services</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
            {cats.map((c) => {
              const st = stats[c.id];
              return (
                <Link key={c.slug} href={`/services/${c.slug}`} className="flex flex-col gap-2.5 rounded-2xl border border-line p-5 text-ink transition-shadow hover:border-brand hover:shadow-md">
                  <CategoryIcon icon={c.icon} size={28} className="text-brand" strokeWidth={2} />
                  <b className="text-[17px]">{c.name}</b>
                  <span className="text-sm text-muted">
                    {st?.min_price ? `From ${gbp(st.min_price)}${unitLabel(st.unit ?? "")}` : c.priceHint} · {st?.pros ?? 0} pros
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-ink px-5 py-16 text-white sm:px-12">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-8">
          <h2 className="font-display text-[32px] font-bold sm:text-4xl">How Handly works</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6">
            {[
              ["Book or get quotes", "Book a fixed-price service, or describe the job and compare quotes from local pros."],
              ["Pay safely", "Pay in full or a 30% deposit. Handly holds the money until you confirm the job is done."],
              ["Job done, then review", "Chat with your pro, track the job, then rate quality, punctuality and value."],
            ].map(([t, b], i) => (
              <div key={t} className="flex flex-col gap-2.5 rounded-2xl bg-ink-2 p-6">
                <span className="font-display text-4xl font-extrabold text-accent">{i + 1}</span>
                <b className="text-[19px]">{t}</b>
                <span className="text-[15px] leading-relaxed text-[#C6D6CF]">{b}</span>
              </div>
            ))}
          </div>
          <Link href="/how-it-works" className="self-start font-bold text-accent">
            More about how it works →
          </Link>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-12">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-[32px] font-bold sm:text-4xl">Top rated near {outward}</h2>
            <Link href={`/search?postcode=${encodeURIComponent(postcode)}&sort=rating&radius=15`} className="font-semibold text-brand">
              See all pros →
            </Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-5">
            {top.items.slice(0, 4).map((p) => (
              <ProTile
                key={p.userId}
                p={{ ...p, catSlug: cats.find((c) => p.categoryIds.includes(c.id))?.slug ?? "cleaning" }}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-12">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-6 rounded-3xl bg-brand p-8 text-white sm:p-12">
          <div className="flex flex-[1_1_440px] flex-col gap-2.5">
            <h2 className="font-display text-[32px] font-bold sm:text-4xl">Are you a local pro?</h2>
            <p className="text-[17px] leading-relaxed text-[#D4EBE1]">Get matched with jobs in your area, send quotes, and get paid to your bank after every job. Free to join.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/become-a-pro" className={btn({ variant: "accent", size: "lg" })}>
              Join as a pro
            </Link>
            <Link href="/pricing" className="inline-flex min-h-14 items-center rounded-xl border-[1.5px] border-[#6FB39A] px-6 font-semibold text-white">
              See plans
            </Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
