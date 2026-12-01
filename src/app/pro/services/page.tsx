import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { PageTitle, Pill, cx } from "@/components/ui";
import { gbp, unitLabel } from "@/lib/format";
import { ServiceEditor, ServiceForm } from "../forms";
import { toggleServiceAction } from "../actions";

export const metadata: Metadata = { title: "Services" };

export default async function Services() {
  const { user } = await requireProvider();
  const svcs = await db.select().from(schema.services).where(eq(schema.services.providerId, user.id)).orderBy(asc(schema.services.title));
  const cats = await db
    .select({ id: schema.categories.id, name: schema.categories.name })
    .from(schema.providerCategories)
    .innerJoin(schema.categories, eq(schema.categories.id, schema.providerCategories.categoryId))
    .where(eq(schema.providerCategories.providerId, user.id));
  return (
    <div className="flex max-w-[960px] flex-col gap-5">
      <PageTitle title="Services and prices" />
      <div className="overflow-hidden rounded-2xl bg-white">
        {svcs.map((s) => (
          <div key={s.id} className={cx("flex flex-wrap items-center gap-4 border-b border-mist px-5 py-4 last:border-0", !s.active && "opacity-60")}>
            <span className="flex min-w-[220px] flex-1 flex-col gap-0.5">
              <b className="flex items-center gap-2">
                {s.title} {!s.active && <Pill>Hidden</Pill>}
              </b>
              <span className="text-sm text-muted">
                {cats.find((c) => c.id === s.categoryId)?.name} · {s.description || "No description"}
                {s.options.tiers?.length ? ` · ${s.options.tiers.length} size prices` : ""}
              </span>
            </span>
            <b>{s.unit === "quote" ? "Quote" : `${s.options.tiers?.length ? "from " : ""}${gbp(s.priceFrom)}${unitLabel(s.unit)}`}</b>
            <form action={toggleServiceAction}>
              <input type="hidden" name="id" value={s.id} />
              <button className="text-sm font-semibold text-muted hover:text-ink">{s.active ? "Hide" : "Show"}</button>
            </form>
            <ServiceEditor
              svc={{ id: s.id, title: s.title, description: s.description, unit: s.unit, priceFrom: s.priceFrom, minimum: s.minimum, durationMins: s.durationMins, categoryId: s.categoryId, active: s.active, tiers: s.options.tiers?.length ?? 0 }}
              cats={cats}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-6">
        <b className="text-lg">Add a service</b>
        <ServiceForm cats={cats} />
      </div>
    </div>
  );
}
