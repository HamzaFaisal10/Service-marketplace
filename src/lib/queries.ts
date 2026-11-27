import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { distanceKm, geocode, type Place } from "./geo";

const { providers, categories, services, providerCategories, availability, timeOff, users } = schema;

export async function getCategories() {
  return db.select().from(categories).where(eq(categories.active, true)).orderBy(asc(categories.sortOrder));
}

export async function categoryStats() {
  const rows = await db.execute<{ category_id: string; pros: number; min_price: number | null; unit: string | null }>(sql`
    select pc.category_id, count(distinct p.user_id)::int as pros,
      (select min(s.price_from) from services s join providers p2 on p2.user_id = s.provider_id
        where s.category_id = pc.category_id and s.price_from > 0 and p2.verification_status = 'approved' and s.active) as min_price,
      (select s.unit from services s join providers p3 on p3.user_id = s.provider_id
        where s.category_id = pc.category_id and s.price_from > 0 and p3.verification_status = 'approved' and s.active
        order by s.price_from asc limit 1) as unit
    from provider_categories pc join providers p on p.user_id = pc.provider_id
    where p.verification_status = 'approved'
    group by pc.category_id`);
  return Object.fromEntries(rows.map((r) => [r.category_id, r]));
}

export type SearchParams = {
  category?: string;
  postcode?: string;
  radius?: string;
  verified?: string;
  insured?: string;
  rating?: string;
  min?: string;
  max?: string;
  date?: string;
  sort?: string;
  page?: string;
};

export type SearchResult = Awaited<ReturnType<typeof searchProviders>>;

export async function searchProviders(q: SearchParams) {
  const cats = await getCategories();
  const cat = cats.find((c) => c.slug === q.category) ?? null;
  const place: Place | null = (await geocode(q.postcode || "LS6 2AB")) ?? (await geocode("LS6 2AB"));
  const radius = Math.min(50, Math.max(1, Number(q.radius) || 10));

  // Only approved (verified) providers are ever listed publicly.
  const conds = [eq(providers.verificationStatus, "approved")];
  if (q.insured === "1") conds.push(eq(providers.insured, true));
  if (cat) conds.push(sql`exists (select 1 from provider_categories pc where pc.provider_id = ${providers.userId} and pc.category_id = ${cat.id})`);

  const rows = await db.select().from(providers).where(and(...conds));
  if (!rows.length) return { cat, cats, place, radius, total: 0, items: [], page: 1, pages: 1 };
  const ids = rows.map((r) => r.userId);
  const svc = await db.select().from(services).where(and(inArray(services.providerId, ids), eq(services.active, true)));
  const pcs = await db.select().from(providerCategories).where(inArray(providerCategories.providerId, ids));

  let dateWeekday: number | null = null;
  let offIds = new Set<string>();
  let availIds = new Set<string>();
  if (q.date) {
    const d = new Date(`${q.date}T12:00:00Z`);
    if (!isNaN(d.getTime())) {
      dateWeekday = d.getUTCDay();
      const av = await db.select({ p: availability.providerId }).from(availability).where(and(inArray(availability.providerId, ids), eq(availability.weekday, dateWeekday)));
      availIds = new Set(av.map((a) => a.p));
      const off = await db.select({ p: timeOff.providerId }).from(timeOff).where(and(inArray(timeOff.providerId, ids), eq(timeOff.date, q.date)));
      offIds = new Set(off.map((o) => o.p));
    }
  }

  const minRating = Number(q.rating) || 0;
  const minP = q.min ? Number(q.min) * 100 : 0;
  const maxP = q.max ? Number(q.max) * 100 : Infinity;

  let items = rows
    .map((p) => {
      const mine = svc.filter((s) => s.providerId === p.userId && (!cat || s.categoryId === cat.id));
      const priced = mine.filter((s) => s.priceFrom > 0).sort((a, b) => a.priceFrom - b.priceFrom);
      const from = priced[0] ?? null;
      const dist = place && p.lat != null && p.lng != null ? distanceKm(place, { lat: p.lat, lng: p.lng }) : 0;
      return {
        ...p,
        distance: dist,
        fromPrice: from?.priceFrom ?? null,
        fromUnit: from?.unit ?? null,
        categoryIds: pcs.filter((x) => x.providerId === p.userId).map((x) => x.categoryId),
        availableOnDate: dateWeekday == null ? null : availIds.has(p.userId) && !offIds.has(p.userId),
      };
    })
    .filter((p) => p.distance <= Math.min(radius, p.serviceRadiusKm + 2) || p.distance <= Math.min(radius, 3))
    .filter((p) => (minRating ? p.ratingAvg >= minRating : true))
    .filter((p) => (p.fromPrice == null ? !q.min && !q.max : p.fromPrice >= minP && p.fromPrice <= maxP))
    .filter((p) => (dateWeekday == null ? true : p.availableOnDate));

  const sort = q.sort ?? "best";
  items.sort((a, b) => {
    // Weighted rating so 5.0 from 2 reviews doesn't beat 4.8 from 40.
    const w = (x: typeof a) => (x.ratingAvg * x.ratingCount + 4.3 * 4) / (x.ratingCount + 4);
    if (sort === "rating") return w(b) - w(a);
    if (sort === "price") return (a.fromPrice ?? 1e9) - (b.fromPrice ?? 1e9);
    if (sort === "distance") return a.distance - b.distance;
    const score = (x: typeof a) => (x.plan === "pro" ? 2 : 0) + x.ratingAvg + Math.min(x.ratingCount, 12) / 6 - x.distance / 6;
    return score(b) - score(a);
  });
  const total = items.length;
  const per = 8;
  const pages = Math.max(1, Math.ceil(total / per));
  const page = Math.min(pages, Math.max(1, Number(q.page) || 1));
  items = items.slice((page - 1) * per, page * per);
  return { cat, cats, place, radius, total, items, page, pages };
}

export async function getProviderPublic(slug: string) {
  const p = await db.query.providers.findFirst({ where: eq(providers.slug, slug) });
  if (!p) return null;
  const owner = await db.query.users.findFirst({ where: eq(users.id, p.userId), columns: { name: true, avatarHue: true } });
  const svc = await db.select().from(services).where(and(eq(services.providerId, p.userId), eq(services.active, true))).orderBy(desc(services.priceFrom));
  const cats = await db
    .select({ id: categories.id, slug: categories.slug, name: categories.name, icon: categories.icon })
    .from(providerCategories)
    .innerJoin(categories, eq(categories.id, providerCategories.categoryId))
    .where(eq(providerCategories.providerId, p.userId));
  const av = await db.select().from(availability).where(eq(availability.providerId, p.userId)).orderBy(asc(availability.weekday));
  const reviews = await db
    .select({ r: schema.reviews, name: users.name, hue: users.avatarHue, area: schema.jobs.area, title: schema.jobs.title })
    .from(schema.reviews)
    .innerJoin(users, eq(users.id, schema.reviews.customerId))
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.reviews.jobId))
    .where(eq(schema.reviews.providerId, p.userId))
    .orderBy(desc(schema.reviews.createdAt));
  return { p, owner, services: svc.sort((a, b) => (a.unit === "quote" ? 1 : 0) - (b.unit === "quote" ? 1 : 0)), cats, availability: av, reviews };
}
