import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { ProTile } from "@/components/pro-card";
import { Empty, PageTitle, btn } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { deleteSavedSearchAction } from "@/app/(customer)/actions";

export const metadata: Metadata = { title: "Saved" };

export default async function Saved() {
  const user = await requireUser("customer");
  const favs = await db
    .select({ p: schema.providers, cat: schema.categories.slug, from: schema.services.priceFrom, unit: schema.services.unit })
    .from(schema.favorites)
    .innerJoin(schema.providers, eq(schema.providers.userId, schema.favorites.providerId))
    .leftJoin(schema.providerCategories, eq(schema.providerCategories.providerId, schema.providers.userId))
    .leftJoin(schema.categories, eq(schema.categories.id, schema.providerCategories.categoryId))
    .leftJoin(schema.services, eq(schema.services.providerId, schema.providers.userId))
    .where(eq(schema.favorites.userId, user.id))
    .orderBy(desc(schema.favorites.createdAt));
  const uniq = new Map<string, (typeof favs)[number]>();
  for (const f of favs) {
    const cur = uniq.get(f.p.userId);
    if (!cur || (f.from && f.from > 0 && (!cur.from || f.from < cur.from))) uniq.set(f.p.userId, f);
  }
  const searches = await db.select().from(schema.savedSearches).where(eq(schema.savedSearches.userId, user.id)).orderBy(desc(schema.savedSearches.createdAt));
  return (
    <div className="flex flex-col gap-8">
      <PageTitle title="Saved" />
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Saved pros</h2>
        {uniq.size ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5">
            {[...uniq.values()].map(({ p, cat, from, unit }) => (
              <ProTile key={p.userId} p={{ ...p, catSlug: cat ?? "cleaning", fromPrice: from && from > 0 ? from : null, fromUnit: unit }} />
            ))}
          </div>
        ) : (
          <Empty title="No saved pros yet" body="Tap “Save this pro” on any profile to keep them here." action={<Link href="/search" className={btn()}>Find a pro</Link>} />
        )}
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">Saved searches</h2>
        {searches.length ? (
          <div className="flex flex-col overflow-hidden rounded-2xl bg-white">
            {searches.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center gap-3 border-b border-mist px-5 py-4 last:border-0">
                <Link href={`/search?${s.query}`} className="flex-1 font-semibold text-ink hover:text-brand">
                  {s.label}
                </Link>
                <span className="text-sm text-muted">Saved {timeAgo(s.createdAt)}</span>
                <form action={deleteSavedSearchAction}>
                  <input type="hidden" name="id" value={s.id} />
                  <button className="text-sm font-semibold text-red-700">Remove</button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <Empty title="No saved searches" body="Use “Save this search” on the search page." />
        )}
      </section>
    </div>
  );
}
