import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";

export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "provider") return new Response("Unauthorized", { status: 401 });
  const rows = await db
    .select({ p: schema.payouts, title: schema.jobs.title, number: schema.jobs.number, amount: schema.jobs.amount })
    .from(schema.payouts)
    .leftJoin(schema.jobs, eq(schema.jobs.id, schema.payouts.jobId))
    .where(eq(schema.payouts.providerId, user.id))
    .orderBy(desc(schema.payouts.createdAt));
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    ["Released", "Job", "Reference", "Job price (GBP)", "Commission (GBP)", "Payout (GBP)", "Payout date", "Status"].join(","),
    ...rows.map((r) =>
      [r.p.createdAt.toISOString().slice(0, 10), esc(r.title), r.number ? `HJ-${20000 + r.number}` : "", ((r.amount ?? 0) / 100).toFixed(2), (((r.amount ?? 0) - r.p.amount) / 100).toFixed(2), (r.p.amount / 100).toFixed(2), r.p.scheduledFor.toISOString().slice(0, 10), r.p.status].join(","),
    ),
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="handly-earnings.csv"` } });
}
