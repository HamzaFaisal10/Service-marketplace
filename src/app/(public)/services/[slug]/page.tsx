import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { CategoryIcon } from "@/components/icons";
import { ProTile } from "@/components/pro-card";
import { btn } from "@/components/ui";
import { getCategories, searchProviders } from "@/lib/queries";
import { gbp, unitLabel } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cats = await getCategories();
  const c = cats.find((x) => x.slug === slug);
  return { title: c ? `${c.name} in Leeds, Manchester and Birmingham` : "Service" };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) notFound();
  const cities = [
    { name: "Leeds", postcode: "LS6 2AB" },
    { name: "Manchester", postcode: "M4 6DE" },
    { name: "Birmingham", postcode: "B15 2TT" },
  ];
  const results = await Promise.all(cities.map((c) => searchProviders({ category: slug, postcode: c.postcode, radius: "25", sort: "rating" })));
  const guide = await db.execute<{ title: string; unit: string; low: number; high: number; n: number }>(sql`
    select s.title, s.unit, min(s.price_from)::int as low, max(s.price_from)::int as high, count(*)::int as n
    from services s join providers p on p.user_id = s.provider_id
    where s.category_id = ${cat.id} and p.verification_status = 'approved' and s.unit <> 'quote' and s.active
    group by s.title, s.unit order by n desc limit 6`);

  return (
    <>
      <SiteHeader />
      <section className="bg-mist px-5 py-14 sm:px-12">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-5">
          <nav className="text-sm text-muted" aria-label="Breadcrumb">
            <Link href="/" className="text-brand">Home</Link> / {cat.name}
          </nav>
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-brand">
              <CategoryIcon icon={cat.icon} size={32} />
            </span>
            <h1 className="font-display text-4xl font-extrabold sm:text-5xl">{cat.name}</h1>
          </div>
          <p className="max-w-2xl text-lg text-[#3E4F48]">{cat.description} Every pro is ID-checked, and your payment is held until the job is done.</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/search?category=${cat.slug}`} className={btn({ size: "lg" })}>
              Find {cat.name.toLowerCase()} pros
            </Link>
            <Link href={`/post-job?category=${cat.slug}`} className={btn({ size: "lg", variant: "outline" })}>
              Post a job for quotes
            </Link>
          </div>
        </div>
      </section>
      <div className="mx-auto flex max-w-[1280px] flex-col gap-14 px-5 py-14 sm:px-12">
        {guide.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="font-display text-3xl font-bold">What it costs on Handly</h2>
            <p className="text-muted">Starting prices set by verified pros right now.</p>
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[520px] text-left text-[15px]">
                <thead className="bg-mist text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-5 py-3">Service</th>
                    <th className="px-5 py-3">Price range</th>
                    <th className="px-5 py-3">Pros offering it</th>
                  </tr>
                </thead>
                <tbody>
                  {guide.map((g) => (
                    <tr key={g.title} className="border-t border-line">
                      <td className="px-5 py-3.5 font-semibold">{g.title}</td>
                      <td className="px-5 py-3.5">
                        {g.low === g.high ? gbp(g.low) : `${gbp(g.low)} – ${gbp(g.high)}`}
                        {unitLabel(g.unit)}
                      </td>
                      <td className="px-5 py-3.5">{g.n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {cities.map((c, i) =>
          results[i]!.items.length ? (
            <section key={c.name} className="flex flex-col gap-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="font-display text-3xl font-bold">
                  {cat.name} in {c.name}
                </h2>
                <Link href={`/search?category=${cat.slug}&postcode=${encodeURIComponent(c.postcode)}&radius=25`} className="font-semibold text-brand">
                  All {results[i]!.total} →
                </Link>
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-5">
                {results[i]!.items.slice(0, 4).map((p) => (
                  <ProTile key={p.userId} p={{ ...p, catSlug: cat.slug }} />
                ))}
              </div>
            </section>
          ) : null,
        )}
        <section className="flex flex-col gap-3 rounded-3xl bg-ink p-8 text-white sm:p-10">
          <h2 className="font-display text-3xl font-bold">What pros will ask you</h2>
          <p className="text-[#C6D6CF]">When you post a {cat.name.toLowerCase()} job we ask these questions, so quotes are accurate first time.</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {cat.fieldSchema.map((f) => (
              <li key={f.key} className="rounded-xl bg-ink-2 px-4 py-3">
                <b>{f.label}</b>
                {f.options && <span className="block text-sm text-[#C6D6CF]">{f.options.join(" · ")}</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <SiteFooter />
    </>
  );
}
