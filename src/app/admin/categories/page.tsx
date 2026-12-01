import type { Metadata } from "next";
import { asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { CategoryIcon } from "@/components/icons";
import { PageTitle, Pill, cx } from "@/components/ui";
import Link from "next/link";
import { CategoryForm } from "./form";

export const metadata: Metadata = { title: "Categories" };

export default async function Categories({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const cats = await db
    .select({ c: schema.categories, pros: sql<number>`(select count(*)::int from provider_categories pc join providers p on p.user_id = pc.provider_id where pc.category_id = ${schema.categories.id} and p.verification_status = 'approved')`, jobs: sql<number>`(select count(*)::int from jobs j where j.category_id = ${schema.categories.id})` })
    .from(schema.categories)
    .orderBy(asc(schema.categories.sortOrder));
  const sel = id === "new" ? null : cats.find((x) => x.c.id === id)?.c ?? cats[0]?.c;
  return (
    <div className="flex flex-col gap-4">
      <PageTitle title="Categories" eyebrow="The questions here build the post-a-job form for each category" />
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 max-w-[340px] flex-[1_1_280px] overflow-hidden rounded-2xl bg-white">
          {cats.map(({ c, pros, jobs }) => (
            <Link key={c.id} href={`/admin/categories?id=${c.id}`} className={cx("flex items-center gap-3 border-b border-mist px-4 py-3 text-ink last:border-0", sel?.id === c.id && "bg-brand-50")}>
              <CategoryIcon icon={c.icon} size={20} className="text-brand" />
              <span className="flex flex-1 flex-col">
                <b className="text-sm">{c.name}</b>
                <span className="text-xs text-muted">{pros} pros · {jobs} jobs · {c.fieldSchema.length} questions</span>
              </span>
              {!c.active && <Pill>Hidden</Pill>}
            </Link>
          ))}
          <Link href="/admin/categories?id=new" className="block px-4 py-3.5 font-bold text-brand">+ New category</Link>
        </div>
        <section className="min-w-0 flex-[999_1_480px] rounded-2xl bg-white p-6">
          <CategoryForm key={sel?.id ?? "new"} cat={sel ? { id: sel.id, name: sel.name, description: sel.description, priceHint: sel.priceHint, active: sel.active, fields: sel.fieldSchema } : null} />
        </section>
      </div>
    </div>
  );
}
