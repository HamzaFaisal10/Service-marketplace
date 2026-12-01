"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { geocode } from "@/lib/geo";
import { notify } from "@/lib/notify";
import { getSettings } from "@/lib/settings";
import { ActionError, finishJob, replyReview, respondDispute, sendQuote, startJob, withdrawQuote } from "@/lib/jobs";

export type ProState = { error?: string; ok?: string } | undefined;

function fail(e: unknown): ProState {
  unstable_rethrow(e);
  if (e instanceof ActionError) return { error: e.message };
  console.error(e);
  return { error: "Something went wrong. Please try again." };
}
const pounds = (v: FormDataEntryValue | null) => Math.round(Number(String(v ?? "").replace(/[£,\s]/g, "")) * 100);
const json = <T,>(v: FormDataEntryValue | null, d: T): T => {
  try {
    return JSON.parse(String(v ?? "")) as T;
  } catch {
    return d;
  }
};

/* ---------- Onboarding ---------- */

export async function saveOnboardingAction(_: ProState, form: FormData): Promise<ProState> {
  const { user, provider } = await requireProvider();
  const step = Number(form.get("step"));
  try {
    if (step === 1) {
      const businessName = String(form.get("businessName") ?? "").trim();
      const bio = String(form.get("bio") ?? "").trim();
      if (businessName.length < 2) return { error: "Enter your business name" };
      if (bio.length < 30) return { error: "Write a short bio (at least 30 characters) so customers know what you do" };
      await db.update(schema.providers).set({ businessName, bio: bio.slice(0, 800), businessType: String(form.get("businessType") ?? "Sole trader"), yearsTrading: Math.max(0, Number(form.get("yearsTrading")) || 0) }).where(eq(schema.providers.userId, user.id));
      await db.update(schema.users).set({ phone: String(form.get("phone") ?? "") || null }).where(eq(schema.users.id, user.id));
    }
    if (step === 2) {
      const cats = form.getAll("categories").map(String);
      if (!cats.length) return { error: "Choose at least one category" };
      await db.delete(schema.providerCategories).where(eq(schema.providerCategories.providerId, user.id));
      await db.insert(schema.providerCategories).values(cats.map((c) => ({ providerId: user.id, categoryId: c })));
      const svcs = json<{ title: string; categoryId: string; unit: string; price: string }[]>(form.get("services"), []).filter((s) => s.title.trim());
      if (!svcs.length) return { error: "Add at least one service with a price" };
      await db.delete(schema.services).where(eq(schema.services.providerId, user.id));
      await db.insert(schema.services).values(
        svcs.map((s) => ({
          providerId: user.id, categoryId: cats.includes(s.categoryId) ? s.categoryId : cats[0]!, title: s.title.trim().slice(0, 80),
          unit: (["fixed", "hour", "callout", "quote"].includes(s.unit) ? s.unit : "fixed") as "fixed", priceFrom: s.unit === "quote" ? 0 : pounds(s.price), minimum: s.unit === "hour" ? 2 : 1,
          durationMins: s.unit === "hour" ? 120 : 90,
        })),
      );
    }
    if (step === 3) {
      const place = await geocode(String(form.get("postcode") ?? ""));
      if (!place) return { error: "We couldn't find that postcode. Handly covers Leeds, Manchester and Birmingham." };
      await db.update(schema.providers).set({ basePostcode: place.postcode, lat: place.lat, lng: place.lng, area: place.area, city: place.city, serviceRadiusKm: Math.min(50, Math.max(2, Number(form.get("radius")) || 10)) }).where(eq(schema.providers.userId, user.id));
      await saveHours(user.id, form);
    }
    if (step === 4) {
      const docs = json<{ type: "id" | "insurance" | "certificate"; url: string; name: string; sizeKb: number }[]>(form.get("docs"), []);
      if (!docs.some((d) => d.type === "id")) return { error: "Upload a photo ID to continue" };
      await db.delete(schema.verificationDocs).where(and(eq(schema.verificationDocs.providerId, user.id), eq(schema.verificationDocs.status, "pending")));
      await db.insert(schema.verificationDocs).values(docs.map((d) => ({ providerId: user.id, type: d.type, url: d.url, fileName: d.name.slice(0, 120), sizeKb: d.sizeKb })));
      await db.update(schema.providers).set({ insured: docs.some((d) => d.type === "insurance") }).where(eq(schema.providers.userId, user.id));
    }
    if (step === 5) {
      const bank = String(form.get("bank") ?? "");
      const holder = String(form.get("holder") ?? "").trim();
      if (!bank || holder.length < 2) return { error: "Choose your bank and enter the account holder name" };
      const plan = form.get("plan") === "pro" ? "pro" : "basic";
      await db.update(schema.providers).set({ payoutConnected: true, payoutBank: `${bank} · ${holder}`, plan, planRenewsAt: plan === "pro" ? new Date(Date.now() + 30 * 86400000) : null }).where(eq(schema.providers.userId, user.id));
    }
    const next = Math.max(provider.onboardingStep, step + 1);
    await db.update(schema.providers).set({ onboardingStep: next }).where(eq(schema.providers.userId, user.id));
    if (step === 5) {
      await db.update(schema.providers).set({ verificationStatus: "pending", submittedAt: new Date(), rejectionNote: null }).where(eq(schema.providers.userId, user.id));
      const admins = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.role, "admin"));
      for (const a of admins) await notify(a.id, { type: "verification", title: `New pro to verify: ${provider.businessName}`, body: `${provider.city ?? ""} · submitted just now`, href: "/admin/verification" });
      await notify(user.id, { type: "verification", title: "Thanks, we're checking your documents", body: "Most pros are approved within 1 working day. We'll let you know here." });
    }
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/pro", "layout");
  redirect(step >= 5 ? "/pro?submitted=1" : `/pro/onboarding?step=${step + 1}`);
}

async function saveHours(providerId: string, form: FormData) {
  const rows: { providerId: string; weekday: number; startMin: number; endMin: number }[] = [];
  for (let d = 0; d < 7; d++) {
    if (form.get(`on_${d}`) !== "on") continue;
    const [sh, sm] = String(form.get(`start_${d}`) ?? "08:00").split(":").map(Number);
    const [eh, em] = String(form.get(`end_${d}`) ?? "18:00").split(":").map(Number);
    const s = (sh ?? 8) * 60 + (sm ?? 0);
    const e = (eh ?? 18) * 60 + (em ?? 0);
    if (e > s) rows.push({ providerId, weekday: d, startMin: s, endMin: e });
  }
  await db.delete(schema.availability).where(eq(schema.availability.providerId, providerId));
  if (rows.length) await db.insert(schema.availability).values(rows);
}

/* ---------- Requests and jobs ---------- */

export async function sendQuoteAction(_: ProState, form: FormData): Promise<ProState> {
  const { user } = await requireProvider();
  const jobId = String(form.get("jobId"));
  try {
    const amount = pounds(form.get("amount"));
    if (!amount || amount < 1000) return { error: "Enter a price of at least £10" };
    const message = String(form.get("message") ?? "").trim();
    if (message.length < 10) return { error: "Add a short message so the customer knows what's included" };
    await sendQuote(user, jobId, { amount, message: message.slice(0, 800), validDays: Number(form.get("valid")) || 3, availableFrom: String(form.get("availableFrom") ?? "This week") });
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/pro", "layout");
  return { ok: "Quote sent. We'll let you know if the customer accepts." };
}

export async function withdrawQuoteAction(form: FormData) {
  const { user } = await requireProvider();
  await withdrawQuote(user, String(form.get("quoteId")));
  revalidatePath("/pro", "layout");
}

export async function dismissRequestAction(form: FormData) {
  const { user } = await requireProvider();
  await db.update(schema.jobInvites).set({ dismissed: true }).where(and(eq(schema.jobInvites.jobId, String(form.get("jobId"))), eq(schema.jobInvites.providerId, user.id)));
  revalidatePath("/pro", "layout");
  redirect("/pro/requests");
}

export async function jobStepAction(_: ProState, form: FormData): Promise<ProState> {
  const { user } = await requireProvider();
  const jobId = String(form.get("jobId"));
  try {
    const step = String(form.get("step"));
    if (step === "start") await startJob(user, jobId);
    else if (step === "finish") await finishJob(user, jobId);
    else if (step === "dispute") {
      const t = String(form.get("response") ?? "").trim();
      if (t.length < 10) return { error: "Explain your side in a sentence or two" };
      await respondDispute(user, jobId, t.slice(0, 1500));
    }
  } catch (e) {
    return fail(e);
  }
  revalidatePath(`/pro/jobs/${jobId}`);
  return undefined;
}

/* ---------- Profile, services, hours, plan ---------- */

export async function saveServiceAction(_: ProState, form: FormData): Promise<ProState> {
  const { user } = await requireProvider();
  const id = String(form.get("id") ?? "");
  const title = String(form.get("title") ?? "").trim();
  const unit = String(form.get("unit") ?? "fixed") as "fixed" | "hour" | "callout" | "quote";
  const price = unit === "quote" ? 0 : pounds(form.get("price"));
  if (title.length < 3) return { error: "Give the service a name" };
  if (unit !== "quote" && (!price || price < 500)) return { error: "Enter a price of at least £5" };
  const cats = await db.select().from(schema.providerCategories).where(eq(schema.providerCategories.providerId, user.id));
  const categoryId = String(form.get("categoryId") ?? cats[0]?.categoryId);
  if (!cats.some((c) => c.categoryId === categoryId)) return { error: "Choose one of your categories" };
  const values = {
    title: title.slice(0, 80), description: String(form.get("description") ?? "").slice(0, 300), unit, priceFrom: price, categoryId,
    minimum: Math.max(1, Number(form.get("minimum")) || 1), durationMins: Math.max(30, Number(form.get("duration")) || 120),
  };
  if (id) {
    const own = await db.query.services.findFirst({ where: and(eq(schema.services.id, id), eq(schema.services.providerId, user.id)) });
    if (!own) return { error: "Service not found" };
    // Changing the base price clears tier prices so they can't contradict it.
    await db.update(schema.services).set({ ...values, options: own.priceFrom !== price ? { addons: own.options.addons } : own.options }).where(eq(schema.services.id, id));
  } else await db.insert(schema.services).values({ ...values, providerId: user.id });
  revalidatePath("/pro/services");
  return { ok: "Saved" };
}

export async function toggleServiceAction(form: FormData) {
  const { user } = await requireProvider();
  const id = String(form.get("id"));
  await db.update(schema.services).set({ active: sql`not ${schema.services.active}` }).where(and(eq(schema.services.id, id), eq(schema.services.providerId, user.id)));
  revalidatePath("/pro/services");
}

export async function saveHoursAction(_: ProState, form: FormData): Promise<ProState> {
  const { user } = await requireProvider();
  await saveHours(user.id, form);
  revalidatePath("/pro/availability");
  return { ok: "Weekly hours saved" };
}

export async function addTimeOffAction(form: FormData) {
  const { user } = await requireProvider();
  const date = String(form.get("date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  await db.insert(schema.timeOff).values({ providerId: user.id, date, note: String(form.get("note") ?? "") || null });
  revalidatePath("/pro/availability");
  revalidatePath("/pro/calendar");
}

export async function removeTimeOffAction(form: FormData) {
  const { user } = await requireProvider();
  await db.delete(schema.timeOff).where(and(eq(schema.timeOff.id, String(form.get("id"))), eq(schema.timeOff.providerId, user.id)));
  revalidatePath("/pro/availability");
  revalidatePath("/pro/calendar");
}

export async function replyReviewAction(_: ProState, form: FormData): Promise<ProState> {
  const { user } = await requireProvider();
  try {
    const t = String(form.get("reply") ?? "").trim();
    if (t.length < 2) return { error: "Write a reply" };
    await replyReview(user, String(form.get("reviewId")), t.slice(0, 600));
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/pro/reviews");
  return { ok: "Reply posted" };
}

export async function changePlanAction(form: FormData) {
  const { user, provider } = await requireProvider();
  const plan = form.get("plan") === "pro" ? "pro" : "basic";
  if (plan === provider.plan) return;
  const s = await getSettings();
  await db.update(schema.providers).set({ plan, planRenewsAt: plan === "pro" ? new Date(Date.now() + 30 * 86400000) : null }).where(eq(schema.providers.userId, user.id));
  await notify(user.id, {
    type: "plan",
    title: plan === "pro" ? "You're on the Pro plan" : "You're on the Basic plan",
    body: plan === "pro" ? `Commission is now ${Math.round(s.commission.pro * 100)}% and you're featured in search.` : `Commission is ${Math.round(s.commission.basic * 100)}% from your next job.`,
  });
  revalidatePath("/pro", "layout");
}

export async function saveProfileAction(_: ProState, form: FormData): Promise<ProState> {
  const { user } = await requireProvider();
  const bio = String(form.get("bio") ?? "").trim();
  const businessName = String(form.get("businessName") ?? "").trim();
  if (businessName.length < 2 || bio.length < 30) return { error: "Business name and a bio of at least 30 characters are required" };
  const radius = Math.min(50, Math.max(2, Number(form.get("radius")) || 10));
  await db
    .update(schema.providers)
    .set({ businessName, bio: bio.slice(0, 800), serviceRadiusKm: radius, gallery: json<string[]>(form.get("gallery"), []).slice(0, 8), yearsTrading: Math.max(0, Number(form.get("yearsTrading")) || 0) })
    .where(eq(schema.providers.userId, user.id));
  await db.update(schema.users).set({ phone: String(form.get("phone") ?? "") || null }).where(eq(schema.users.id, user.id));
  revalidatePath("/pro", "layout");
  return { ok: "Profile saved" };
}
