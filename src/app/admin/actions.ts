"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { FieldDef } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { ActionError, refundJob, resolveDispute } from "@/lib/jobs";
import { slugify } from "@/lib/format";

export type AdminState = { error?: string; ok?: string } | undefined;

function fail(e: unknown): AdminState {
  unstable_rethrow(e);
  if (e instanceof ActionError) return { error: e.message };
  console.error(e);
  return { error: "Something went wrong. Please try again." };
}

export async function verifyProviderAction(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireUser("admin");
  const providerId = String(form.get("providerId"));
  const decision = String(form.get("decision"));
  const note = String(form.get("note") ?? "").trim();
  const p = await db.query.providers.findFirst({ where: eq(schema.providers.userId, providerId) });
  if (!p) return { error: "Pro not found" };
  if (decision === "reject" && note.length < 10) return { error: "Tell the pro what to fix (at least 10 characters)" };
  const now = new Date();
  if (decision === "approve") {
    await db.update(schema.providers).set({ verificationStatus: "approved", verifiedAt: now, rejectionNote: null }).where(eq(schema.providers.userId, providerId));
    await db.update(schema.verificationDocs).set({ status: "approved", reviewedBy: admin.id, reviewedAt: now }).where(eq(schema.verificationDocs.providerId, providerId));
    await notify(providerId, { type: "verification", title: "You're verified", body: "Your Verified badge is live and customers near you can now find and book you.", href: "/pro" });
  } else {
    await db.update(schema.providers).set({ verificationStatus: "rejected", rejectionNote: note }).where(eq(schema.providers.userId, providerId));
    await db.update(schema.verificationDocs).set({ status: "rejected", reviewedBy: admin.id, reviewedAt: now }).where(and(eq(schema.verificationDocs.providerId, providerId), eq(schema.verificationDocs.status, "pending")));
    await notify(providerId, { type: "verification", title: "Action needed on your verification", body: note, href: "/pro/onboarding?step=4" });
  }
  revalidatePath("/admin", "layout");
  return { ok: decision === "approve" ? `${p.businessName} is now live in search with the Verified badge. We've notified them.` : `${p.businessName} has been asked to fix their documents.` };
}

export async function resolveDisputeAction(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireUser("admin");
  try {
    const resolution = String(form.get("resolution")) as "refund" | "partial" | "release";
    if (!["refund", "partial", "release"].includes(resolution)) return { error: "Choose a resolution" };
    const refundAmount = Math.round(Number(String(form.get("refundAmount") ?? "0").replace(/[£,]/g, "")) * 100);
    if (resolution === "partial" && refundAmount <= 0) return { error: "Enter the amount to refund" };
    const note = String(form.get("note") ?? "").trim();
    if (note.length < 10) return { error: "Add a short note explaining the decision. Both sides will see it." };
    await resolveDispute(admin, String(form.get("disputeId")), { resolution, refundAmount, note });
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/admin", "layout");
  return { ok: "Dispute resolved. Both sides have been notified." };
}

export async function refundJobAction(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireUser("admin");
  const jobId = String(form.get("jobId"));
  try {
    const amount = Math.round(Number(String(form.get("amount") ?? "0").replace(/[£,]/g, "")) * 100);
    const reason = String(form.get("reason") ?? "").trim();
    if (amount <= 0) return { error: "Enter an amount" };
    if (reason.length < 5) return { error: "Give a reason" };
    const done = await refundJob(jobId, amount, reason, admin.id);
    if (!done) return { error: "Nothing left to refund on this job" };
  } catch (e) {
    return fail(e);
  }
  revalidatePath(`/admin/jobs/${jobId}`);
  return { ok: "Refund issued" };
}

export async function toggleSuspendAction(form: FormData) {
  await requireUser("admin");
  const id = String(form.get("userId"));
  await db.update(schema.users).set({ suspended: sql`not ${schema.users.suspended}` }).where(and(eq(schema.users.id, id), sql`${schema.users.role} <> 'admin'`));
  revalidatePath("/admin/users");
}

export async function runPayoutsAction() {
  await requireUser("admin");
  const due = await db.select().from(schema.payouts).where(and(eq(schema.payouts.status, "scheduled"), lte(schema.payouts.scheduledFor, new Date(Date.now() + 7 * 86400000))));
  const byPro = new Map<string, number>();
  for (const p of due) byPro.set(p.providerId, (byPro.get(p.providerId) ?? 0) + p.amount);
  if (due.length) await db.update(schema.payouts).set({ status: "paid", paidAt: new Date() }).where(inArray(schema.payouts.id, due.map((d) => d.id)));
  for (const [pro, amt] of byPro) await notify(pro, { type: "payout", title: `Payout sent: £${(amt / 100).toFixed(2)}`, body: "It should reach your bank within 1 working day.", href: "/pro/earnings" });
  revalidatePath("/admin/payouts");
  redirect(`/admin/payouts?ran=${due.length}`);
}

export async function saveSettingsAction(_: AdminState, form: FormData): Promise<AdminState> {
  await requireUser("admin");
  const pct = (k: string) => Number(form.get(k)) / 100;
  const basic = pct("basic");
  const pro = pct("pro");
  const dep = pct("deposit");
  if (!(basic > 0 && basic < 0.5 && pro > 0 && pro <= basic)) return { error: "Commission must be between 0 and 50%, and Pro can't be higher than Basic" };
  if (!(dep >= 0.1 && dep <= 0.9)) return { error: "Deposit must be between 10% and 90%" };
  const rows: [string, unknown][] = [
    ["commission", { basic, pro }],
    ["serviceFee", Math.round(Number(form.get("serviceFee")) * 100)],
    ["depositPct", dep],
    ["autoReleaseHours", Math.max(12, Math.min(240, Number(form.get("autoRelease")) || 72))],
    ["proPlanPrice", Math.round(Number(form.get("proPrice")) * 100)],
  ];
  for (const [key, value] of rows) await db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } });
  revalidatePath("/", "layout");
  return { ok: "Saved. New rates apply to jobs accepted from now on." };
}

export async function saveCategoryAction(_: AdminState, form: FormData): Promise<AdminState> {
  await requireUser("admin");
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 3) return { error: "Name is too short" };
  let fields: FieldDef[];
  try {
    fields = (JSON.parse(String(form.get("fields") ?? "[]")) as FieldDef[])
      .filter((f) => f.label.trim())
      .map((f) => ({ key: f.key || slugify(f.label).replace(/-/g, "_").slice(0, 24), label: f.label.trim(), type: f.type, required: !!f.required, options: f.type === "select" ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined }));
  } catch {
    return { error: "Couldn't read the form fields" };
  }
  if (fields.some((f) => f.type === "select" && (!f.options || f.options.length < 2))) return { error: "Dropdown questions need at least two options" };
  const values = { name, description: String(form.get("description") ?? ""), priceHint: String(form.get("priceHint") ?? ""), fieldSchema: fields, active: form.get("active") === "on" };
  if (id) await db.update(schema.categories).set(values).where(eq(schema.categories.id, id));
  else {
    const [row] = await db.select({ n: sql<number>`coalesce(max(${schema.categories.sortOrder}), 0)::int + 1` }).from(schema.categories);
    const n = row?.n ?? 99;
    await db.insert(schema.categories).values({ ...values, slug: slugify(name), icon: String(form.get("icon") ?? "hammer"), sortOrder: n });
  }
  revalidatePath("/admin/categories");
  return { ok: "Category saved. The post-a-job form uses these questions straight away." };
}
