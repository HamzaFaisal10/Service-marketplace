"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { geocode } from "@/lib/geo";
import {
  ActionError, acceptQuote, cancelJob, completeJob, createInstantJob, createQuoteJob, openDispute, payJob, postReview, sendMessage,
} from "@/lib/jobs";

export type ActionState = { error?: string; field?: string } | undefined;

async function customer(next: string) {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (u.role !== "customer") throw new ActionError("Switch to a customer account to do this.");
  return u;
}

function fail(e: unknown): ActionState {
  unstable_rethrow(e);
  if (e instanceof ActionError) return { error: e.message };
  console.error(e);
  return { error: "Something went wrong. Please try again." };
}

const json = (v: FormDataEntryValue | null) => {
  try {
    const x = JSON.parse(String(v ?? "[]"));
    return Array.isArray(x) ? (x as string[]) : [];
  } catch {
    return [];
  }
};

export async function bookAction(_: ActionState, form: FormData): Promise<ActionState> {
  const serviceId = String(form.get("serviceId"));
  let jobId = "";
  try {
    const u = await customer(`/book/${serviceId}`);
    const slot = String(form.get("slot") ?? "");
    if (!slot) return { error: "Pick a date and time", field: "slot" };
    const address = String(form.get("address") ?? "").trim();
    if (address.length < 4) return { error: "Enter the address for the job", field: "address" };
    const place = await geocode(String(form.get("postcode") ?? ""));
    if (!place) return { error: "We couldn't find that postcode", field: "postcode" };
    const job = await createInstantJob(u, {
      serviceId, tier: String(form.get("tier") ?? "") || undefined, addons: form.getAll("addons").map(String), hours: Number(form.get("hours")) || undefined,
      slot, address, postcode: place.postcode, notes: String(form.get("notes") ?? "").slice(0, 1000), place,
    });
    jobId = job.id;
  } catch (e) {
    return fail(e);
  }
  redirect(`/checkout/${jobId}`);
}

export async function postJobAction(_: ActionState, form: FormData): Promise<ActionState> {
  let jobId = "";
  try {
    const u = await customer("/post-job");
    const categoryId = String(form.get("categoryId") ?? "");
    const cat = await db.query.categories.findFirst({ where: eq(schema.categories.id, categoryId) });
    if (!cat) return { error: "Choose what you need" };
    const details: Record<string, string> = {};
    for (const f of cat.fieldSchema) {
      const v = String(form.get(`f_${f.key}`) ?? "").trim();
      if (f.required && !v) return { error: `Please answer "${f.label}"` };
      if (v) details[f.key] = v.slice(0, 120);
    }
    const description = String(form.get("description") ?? "").trim();
    if (description.length < 15) return { error: "Describe the job in a sentence or two so pros can quote accurately", field: "description" };
    const place = await geocode(String(form.get("postcode") ?? ""));
    if (!place) return { error: "We couldn't find that postcode", field: "postcode" };
    const budget = String(form.get("budget") ?? "");
    const [bmin, bmax] = budget ? budget.split("-").map((x) => Number(x) * 100) : [undefined, undefined];
    const title = String(form.get("title") ?? "").trim() || `${details[cat.fieldSchema[0]?.key ?? ""] ?? cat.name} in ${place.area}`;
    const { job } = await createQuoteJob(u, {
      categoryId, title: title.slice(0, 90), description: description.slice(0, 2000), details, photos: json(form.get("photos")).slice(0, 6),
      budgetMin: bmin, budgetMax: bmax, preferredDate: String(form.get("preferredDate") ?? "Flexible"), address: String(form.get("address") ?? ""), place,
      proSlug: String(form.get("pro") ?? "") || undefined,
    });
    jobId = job.id;
  } catch (e) {
    return fail(e);
  }
  redirect(`/account/jobs/${jobId}?posted=1`);
}

export async function acceptQuoteAction(form: FormData) {
  const u = await customer("/account");
  const jobId = await acceptQuote(u, String(form.get("quoteId")));
  redirect(`/checkout/${jobId}`);
}

export async function payAction(_: ActionState, form: FormData): Promise<ActionState> {
  const jobId = String(form.get("jobId"));
  try {
    const u = await customer(`/checkout/${jobId}`);
    const res = await payJob(u, jobId, {
      mode: form.get("mode") === "deposit" ? "deposit" : "full", cardNumber: String(form.get("card") ?? ""), expiry: String(form.get("expiry") ?? ""),
      cvc: String(form.get("cvc") ?? ""), postcode: String(form.get("postcode") ?? ""), saveCard: form.get("save") === "on",
    });
    if (!res.ok) return { error: res.error, field: res.field };
  } catch (e) {
    return fail(e);
  }
  redirect(`/checkout/${jobId}/confirmed`);
}

export async function completeAction(_: ActionState, form: FormData): Promise<ActionState> {
  const jobId = String(form.get("jobId"));
  try {
    const u = await customer(`/account/jobs/${jobId}`);
    await completeJob(jobId, u);
  } catch (e) {
    return fail(e);
  }
  redirect(`/account/jobs/${jobId}/review`);
}

export async function cancelAction(_: ActionState, form: FormData): Promise<ActionState> {
  const jobId = String(form.get("jobId"));
  try {
    const u = await customer(`/account/jobs/${jobId}`);
    await cancelJob(u, jobId);
  } catch (e) {
    return fail(e);
  }
  revalidatePath(`/account/jobs/${jobId}`);
  return undefined;
}

export async function disputeAction(_: ActionState, form: FormData): Promise<ActionState> {
  const jobId = String(form.get("jobId"));
  try {
    const u = await customer(`/account/jobs/${jobId}`);
    const details = String(form.get("details") ?? "").trim();
    if (details.length < 20) return { error: "Tell us what went wrong in a few sentences" };
    await openDispute(u, jobId, { reason: String(form.get("reason") ?? "Other"), details: details.slice(0, 2000), evidence: json(form.get("evidence")).slice(0, 6) });
  } catch (e) {
    return fail(e);
  }
  redirect(`/account/jobs/${jobId}`);
}

export async function reviewAction(_: ActionState, form: FormData): Promise<ActionState> {
  const jobId = String(form.get("jobId"));
  try {
    const u = await customer(`/account/jobs/${jobId}/review`);
    const text = String(form.get("text") ?? "").trim();
    if (text.length < 10) return { error: "Write a sentence or two about the job" };
    await postReview(u, jobId, {
      rating: Number(form.get("rating")), quality: Number(form.get("quality")), punctuality: Number(form.get("punctuality")), value: Number(form.get("value")),
      text: text.slice(0, 1500), photos: json(form.get("photos")).slice(0, 4),
    });
  } catch (e) {
    return fail(e);
  }
  redirect(`/account/jobs/${jobId}?reviewed=1`);
}

export async function sendMessageAction(jobId: string, body: string, imageUrl?: string | null) {
  const u = await currentUser();
  if (!u) return { error: "Please log in" };
  try {
    await sendMessage(u, jobId, body, imageUrl);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof ActionError ? e.message : "Message not sent" };
  }
}

export async function markAllReadAction() {
  const u = await currentUser();
  if (!u) return;
  await db.update(schema.notifications).set({ readAt: new Date() }).where(and(eq(schema.notifications.userId, u.id), isNull(schema.notifications.readAt)));
  revalidatePath("/", "layout");
}

export async function updateProfileAction(_: ActionState, form: FormData): Promise<ActionState> {
  const u = await currentUser();
  if (!u) redirect("/login");
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Enter your name" };
  const place = await geocode(String(form.get("postcode") ?? ""));
  if (!place) return { error: "We couldn't find that postcode" };
  await db.update(schema.users).set({ name, phone: String(form.get("phone") ?? "") || null, postcode: place.postcode, lat: place.lat, lng: place.lng, city: place.city }).where(eq(schema.users.id, u.id));
  revalidatePath("/", "layout");
  return { error: undefined, field: "saved" };
}

export async function deleteSavedSearchAction(form: FormData) {
  const u = await currentUser();
  if (!u) return;
  await db.delete(schema.savedSearches).where(and(eq(schema.savedSearches.id, String(form.get("id"))), eq(schema.savedSearches.userId, u.id)));
  revalidatePath("/account/saved");
}
