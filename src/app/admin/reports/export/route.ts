import { desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { byCategory } from "@/lib/admin-queries";

const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const csv = (rows: unknown[][]) => rows.map((r) => r.map(esc).join(",")).join("\n");

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || user.role !== "admin") return new Response("Unauthorized", { status: 401 });
  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  let body = "";
  if (type === "categories") {
    const days = Number(url.searchParams.get("days")) || 90;
    const rows = await byCategory(days);
    body = csv([["Category", "Completed jobs", "GMV (GBP)", "Handly revenue (GBP)"], ...rows.map((r) => [r.name, r.jobs, (r.gmv / 100).toFixed(2), (r.fees / 100).toFixed(2)])]);
  } else {
    const customer = alias(schema.users, "customer");
    const rows = await db
      .select({ j: schema.jobs, customer: customer.name, pro: schema.providers.businessName, cat: schema.categories.name })
      .from(schema.jobs)
      .innerJoin(customer, eq(customer.id, schema.jobs.customerId))
      .innerJoin(schema.categories, eq(schema.categories.id, schema.jobs.categoryId))
      .leftJoin(schema.providers, eq(schema.providers.userId, schema.jobs.providerId))
      .orderBy(desc(schema.jobs.createdAt));
    body = csv([
      ["Reference", "Created", "Title", "Category", "City", "Customer", "Pro", "Status", "Job price (GBP)", "Service fee (GBP)", "Commission (GBP)"],
      ...rows.map(({ j, customer: c, pro, cat }) => [`HJ-${20000 + j.number}`, j.createdAt.toISOString().slice(0, 10), j.title, cat, j.city, c, pro ?? "", j.status, ((j.amount ?? 0) / 100).toFixed(2), (j.serviceFee / 100).toFixed(2), (Math.round((j.amount ?? 0) * (j.commissionRate ?? 0)) / 100).toFixed(2)]),
    ]);
  }
  return new Response(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="handly-${type ?? "jobs"}.csv"` } });
}
