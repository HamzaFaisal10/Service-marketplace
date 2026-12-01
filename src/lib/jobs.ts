import "server-only";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Job, Service, User } from "@/db/schema";
import { notify } from "./notify";
import { payments } from "./payments";
import { getSettings } from "./settings";
import { recomputeProviderStats } from "./stats";
import { distanceKm } from "./geo";
import { gbp2 } from "./format";

const { jobs, quotes, payments: pay, payouts, messages, providers, disputes, reviews, refunds, jobInvites } = schema;

export class ActionError extends Error {}

export function nextMonday(from = Date.now()) {
  const d = new Date(from);
  const add = ((8 - d.getUTCDay()) % 7) || 7;
  d.setUTCDate(d.getUTCDate() + add);
  d.setUTCHours(9, 0, 0, 0);
  return d;
}

async function systemMessage(jobId: string, body: string) {
  await db.insert(messages).values({ jobId, body, system: true });
}

export async function loadJob(jobId: string) {
  const job = await db.query.jobs.findFirst({ where: eq(jobs.id, jobId) });
  if (!job) throw new ActionError("Job not found");
  return job;
}

function assertCustomer(job: Job, user: User) {
  if (job.customerId !== user.id) throw new ActionError("This isn't your job");
}
function assertProvider(job: Job, user: User) {
  if (job.providerId !== user.id) throw new ActionError("This job isn't assigned to you");
}

/* ---------- Pricing ---------- */

export function priceInstant(service: Service, input: { tier?: string; addons?: string[]; hours?: number }) {
  const items: { label: string; amount: number }[] = [];
  const tiers = service.options.tiers ?? [];
  if (tiers.length) {
    const t = tiers.find((x) => x.label === input.tier) ?? tiers[0]!;
    items.push({ label: `${service.title}, ${t.label}`, amount: t.price });
  } else if (service.unit === "hour") {
    const h = Math.max(service.minimum, Math.min(12, Math.round(input.hours ?? service.minimum)));
    items.push({ label: `${service.title}, ${h} hour${h === 1 ? "" : "s"} × ${gbp2(service.priceFrom)}`, amount: service.priceFrom * h });
  } else {
    items.push({ label: service.unit === "callout" ? `${service.title} call-out` : service.title, amount: service.priceFrom });
  }
  for (const a of service.options.addons ?? []) if (input.addons?.includes(a.label) && a.price > 0) items.push({ label: a.label, amount: a.price });
  return { items, amount: items.reduce((s, i) => s + i.amount, 0) };
}

/* ---------- Availability ---------- */

const ACTIVE: Job["status"][] = ["accepted", "paid", "in_progress"];

export async function availableSlots(providerId: string, durationMins: number, days = 14) {
  const av = await db.select().from(schema.availability).where(eq(schema.availability.providerId, providerId));
  const off = new Set((await db.select().from(schema.timeOff).where(eq(schema.timeOff.providerId, providerId))).map((o) => o.date));
  const booked = await db
    .select({ at: jobs.scheduledAt, svc: schema.services.durationMins })
    .from(jobs)
    .leftJoin(schema.services, eq(schema.services.id, jobs.serviceId))
    .where(and(eq(jobs.providerId, providerId), inArray(jobs.status, ACTIVE), sql`${jobs.scheduledAt} > now()`));
  const busy = booked.filter((b) => b.at).map((b) => ({ s: b.at!.getTime(), e: b.at!.getTime() + (b.svc ?? 120) * 60_000 }));
  const out: { date: string; weekday: number; slots: string[] }[] = [];
  const now = Date.now();
  for (let i = 1; i <= days; i++) {
    const d = new Date(now + i * 86400000);
    const date = d.toISOString().slice(0, 10);
    const wd = d.getUTCDay();
    const rows = av.filter((a) => a.weekday === wd);
    const slots: string[] = [];
    if (!off.has(date)) {
      for (const r of rows) {
        for (let m = r.startMin; m + Math.min(durationMins, 240) <= r.endMin; m += 60) {
          // London is UTC in winter and UTC+1 in summer; slots are stored in UTC.
          const start = Date.parse(`${date}T${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00Z`) - londonOffset(date);
          const end = start + durationMins * 60_000;
          if (!busy.some((b) => start < b.e && end > b.s)) slots.push(new Date(start).toISOString());
        }
      }
    }
    out.push({ date, weekday: wd, slots });
  }
  return out;
}

function londonOffset(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  const london = new Date(d.toLocaleString("en-US", { timeZone: "Europe/London" }));
  const utc = new Date(d.toLocaleString("en-US", { timeZone: "UTC" }));
  return london.getTime() - utc.getTime();
}

/* ---------- Creating jobs ---------- */

export async function createInstantJob(customer: User, input: {
  serviceId: string; tier?: string; addons?: string[]; hours?: number; slot: string; address: string; postcode: string; notes: string;
  place: { lat: number; lng: number; area: string; city: string; postcode: string };
}) {
  const service = await db.query.services.findFirst({ where: eq(schema.services.id, input.serviceId) });
  if (!service || !service.active || service.unit === "quote") throw new ActionError("This service can't be booked online");
  const pro = await db.query.providers.findFirst({ where: eq(providers.userId, service.providerId) });
  if (!pro || pro.verificationStatus !== "approved") throw new ActionError("This pro isn't taking bookings right now");
  const slots = await availableSlots(pro.userId, service.durationMins);
  if (!slots.some((d) => d.slots.includes(input.slot))) throw new ActionError("That time was just taken. Please pick another slot.");
  if (pro.lat != null && pro.lng != null && distanceKm(input.place, { lat: pro.lat, lng: pro.lng }) > pro.serviceRadiusKm + 3)
    throw new ActionError(`${pro.businessName} doesn't cover ${input.place.postcode}. Try a pro closer to you.`);
  const s = await getSettings();
  const priced = priceInstant(service, input);
  const [job] = await db
    .insert(jobs)
    .values({
      customerId: customer.id, providerId: pro.userId, categoryId: service.categoryId, serviceId: service.id, type: "instant",
      title: service.title, description: input.notes, details: input.tier ? { option: input.tier } : {}, lineItems: priced.items,
      address: input.address, postcode: input.place.postcode, area: input.place.area, city: input.place.city, lat: input.place.lat, lng: input.place.lng,
      scheduledAt: new Date(input.slot), amount: priced.amount, serviceFee: s.serviceFee, commissionRate: s.commission[pro.plan],
      status: "accepted", acceptedAt: new Date(),
    })
    .returning();
  return job!;
}

export async function createQuoteJob(customer: User, input: {
  categoryId: string; title: string; description: string; details: Record<string, string>; photos: string[]; budgetMin?: number; budgetMax?: number;
  preferredDate: string; address: string; place: { lat: number; lng: number; area: string; city: string; postcode: string }; proSlug?: string;
}) {
  const [job] = await db
    .insert(jobs)
    .values({
      customerId: customer.id, categoryId: input.categoryId, type: "quote", title: input.title, description: input.description, details: input.details,
      photos: input.photos, address: input.address, postcode: input.place.postcode, area: input.place.area, city: input.place.city,
      lat: input.place.lat, lng: input.place.lng, preferredDate: input.preferredDate, budgetMin: input.budgetMin, budgetMax: input.budgetMax, status: "requested",
    })
    .returning();
  // Match verified pros in this category whose service radius covers the job.
  const candidates = await db
    .select()
    .from(providers)
    .where(and(eq(providers.verificationStatus, "approved"), sql`exists (select 1 from provider_categories pc where pc.provider_id = ${providers.userId} and pc.category_id = ${input.categoryId})`));
  const matched = candidates.filter((p) => p.lat != null && p.lng != null && distanceKm(input.place, { lat: p.lat!, lng: p.lng! }) <= p.serviceRadiusKm + 2);
  if (input.proSlug) {
    const chosen = candidates.find((p) => p.slug === input.proSlug);
    if (chosen && !matched.includes(chosen)) matched.unshift(chosen);
  }
  if (matched.length) {
    await db.insert(jobInvites).values(matched.map((p) => ({ jobId: job!.id, providerId: p.userId }))).onConflictDoNothing();
    for (const p of matched)
      await notify(p.userId, {
        type: "request",
        title: `New job near you: ${input.title}`,
        body: `${input.place.area} · ${input.budgetMin ? `budget ${gbp2(input.budgetMin).replace(".00", "")}–${gbp2(input.budgetMax ?? input.budgetMin).replace(".00", "")}` : "no budget set"}`,
        href: `/pro/requests?job=${job!.id}`,
      });
  }
  await notify(customer.id, { type: "job", title: "Your job is live", body: matched.length ? `${matched.length} verified pros near you have been told about it.` : "We'll let you know as soon as a pro sends a quote.", href: `/account/jobs/${job!.id}` });
  return { job: job!, matched: matched.length };
}

/* ---------- Quotes ---------- */

export async function sendQuote(provider: User, jobId: string, input: { amount: number; message: string; validDays: number; availableFrom: string }) {
  const job = await loadJob(jobId);
  if (!["requested", "quoted"].includes(job.status)) throw new ActionError("This job is no longer taking quotes");
  const invite = await db.query.jobInvites.findFirst({ where: and(eq(jobInvites.jobId, jobId), eq(jobInvites.providerId, provider.id)) });
  if (!invite) throw new ActionError("You weren't matched to this job");
  if (input.amount < 1000) throw new ActionError("Quotes must be at least £10");
  const existing = await db.query.quotes.findFirst({ where: and(eq(quotes.jobId, jobId), eq(quotes.providerId, provider.id), eq(quotes.status, "pending")) });
  const validUntil = new Date(Date.now() + input.validDays * 86400000);
  if (existing) await db.update(quotes).set({ amount: input.amount, message: input.message, validUntil, availableFrom: input.availableFrom }).where(eq(quotes.id, existing.id));
  else await db.insert(quotes).values({ jobId, providerId: provider.id, amount: input.amount, message: input.message, validUntil, availableFrom: input.availableFrom });
  if (job.status === "requested") await db.update(jobs).set({ status: "quoted" }).where(eq(jobs.id, jobId));
  const pro = await db.query.providers.findFirst({ where: eq(providers.userId, provider.id) });
  await notify(job.customerId, { type: "quote", title: `${existing ? "Updated" : "New"} quote from ${pro?.businessName}`, body: `${gbp2(input.amount)} for ${job.title}`, href: `/account/jobs/${jobId}/quotes` });
  await recomputeProviderStats(db, provider.id);
}

export async function withdrawQuote(provider: User, quoteId: string) {
  const q = await db.query.quotes.findFirst({ where: eq(quotes.id, quoteId) });
  if (!q || q.providerId !== provider.id || q.status !== "pending") throw new ActionError("Quote can't be withdrawn");
  await db.update(quotes).set({ status: "withdrawn" }).where(eq(quotes.id, quoteId));
  const left = await db.query.quotes.findFirst({ where: and(eq(quotes.jobId, q.jobId), eq(quotes.status, "pending")) });
  if (!left) await db.update(jobs).set({ status: "requested" }).where(and(eq(jobs.id, q.jobId), eq(jobs.status, "quoted")));
}

export async function acceptQuote(customer: User, quoteId: string) {
  const q = await db.query.quotes.findFirst({ where: eq(quotes.id, quoteId) });
  if (!q) throw new ActionError("Quote not found");
  const job = await loadJob(q.jobId);
  assertCustomer(job, customer);
  if (job.status !== "quoted" || q.status !== "pending") throw new ActionError("This quote can no longer be accepted");
  if (q.validUntil < new Date()) throw new ActionError("This quote has expired. Ask the pro to send a new one.");
  const pro = await db.query.providers.findFirst({ where: eq(providers.userId, q.providerId) });
  const s = await getSettings();
  await db.update(quotes).set({ status: "accepted" }).where(eq(quotes.id, q.id));
  await db.update(quotes).set({ status: "declined" }).where(and(eq(quotes.jobId, job.id), ne(quotes.id, q.id), eq(quotes.status, "pending")));
  await db
    .update(jobs)
    .set({
      providerId: q.providerId, amount: q.amount, serviceFee: s.serviceFee, commissionRate: s.commission[pro!.plan], status: "accepted", acceptedAt: new Date(),
      lineItems: [{ label: `${job.title} (accepted quote)`, amount: q.amount }],
    })
    .where(eq(jobs.id, job.id));
  const others = await db.select({ p: quotes.providerId }).from(quotes).where(and(eq(quotes.jobId, job.id), ne(quotes.id, q.id)));
  for (const o of others) await notify(o.p, { type: "quote", title: `Job taken: ${job.title}`, body: "The customer chose another quote this time.", href: "/pro/requests" });
  await notify(q.providerId, { type: "quote", title: `Quote accepted: ${job.title}`, body: `${customer.name} accepted your ${gbp2(q.amount)} quote. You'll be told when they pay.`, href: `/pro/jobs/${job.id}` });
  return job.id;
}

/* ---------- Payments ---------- */

export async function payJob(customer: User, jobId: string, input: { mode: "full" | "deposit"; cardNumber: string; expiry: string; cvc: string; postcode: string; saveCard: boolean }) {
  const job = await loadJob(jobId);
  assertCustomer(job, customer);
  if (job.status !== "accepted" || !job.amount || !job.providerId) throw new ActionError("This job is already paid or can't be paid yet");
  const s = await getSettings();
  const total = job.amount + job.serviceFee;
  const credit = Math.min(customer.creditPence, total);
  const due = input.mode === "deposit" ? Math.round(total * s.depositPct) : total;
  const charge = Math.max(0, due - credit);
  const res = await payments.charge({ amount: charge, cardNumber: input.cardNumber, expiry: input.expiry, cvc: input.cvc, postcode: input.postcode, description: `Handly job #${job.number}` });
  if (!res.ok) return res;
  const fee = Math.round(job.amount * (job.commissionRate ?? s.commission.basic));
  await db.insert(pay).values({
    jobId, kind: input.mode, amount: due, platformFee: input.mode === "deposit" ? Math.round(fee * s.depositPct) : fee, serviceFee: job.serviceFee,
    cardBrand: res.brand, cardLast4: res.last4, reference: res.reference, status: "held",
  });
  if (credit) await db.update(schema.users).set({ creditPence: customer.creditPence - credit }).where(eq(schema.users.id, customer.id));
  if (input.saveCard) await db.update(schema.users).set({ cardLast4: res.last4 }).where(eq(schema.users.id, customer.id));
  await db.update(jobs).set({ status: "paid", paidAt: new Date(), payMode: input.mode }).where(eq(jobs.id, jobId));
  await systemMessage(jobId, `${customer.name.split(" ")[0]} paid ${gbp2(due)}${input.mode === "deposit" ? " deposit" : ""}. Handly is holding it until the job is complete.`);
  await notify(job.providerId, { type: "payment", title: `${job.type === "instant" ? "New booking" : "Job paid"}: ${job.title}`, body: `${customer.name} paid ${gbp2(due)}${input.mode === "deposit" ? " (30% deposit)" : ""}. Money is held until the job is complete.`, href: `/pro/jobs/${jobId}` });
  await notify(customer.id, { type: "receipt", title: `Receipt for ${job.title}`, body: `${gbp2(due)} paid with ${res.brand} ending ${res.last4}. Reference ${res.reference}.`, href: `/account/jobs/${jobId}` });
  return { ok: true as const };
}

/* ---------- Job progress ---------- */

export async function startJob(provider: User, jobId: string) {
  const job = await loadJob(jobId);
  assertProvider(job, provider);
  if (job.status !== "paid") throw new ActionError("Only paid jobs can be started");
  await db.update(jobs).set({ status: "in_progress", startedAt: new Date() }).where(eq(jobs.id, jobId));
  await systemMessage(jobId, `${provider.name.split(" ")[0]} started the job`);
  await notify(job.customerId, { type: "job", title: `${provider.name.split(" ")[0]} started ${job.title}`, body: "You can chat with them from the job page.", href: `/account/jobs/${jobId}` });
}

export async function finishJob(provider: User, jobId: string) {
  const job = await loadJob(jobId);
  assertProvider(job, provider);
  if (job.status !== "in_progress" || job.providerFinishedAt) throw new ActionError("This job can't be marked finished");
  const s = await getSettings();
  await db.update(jobs).set({ providerFinishedAt: new Date() }).where(eq(jobs.id, jobId));
  await systemMessage(jobId, `${provider.name.split(" ")[0]} marked the job as finished`);
  await notify(job.customerId, { type: "job", title: `Is ${job.title} done?`, body: `Confirm it's complete to release payment, or open a dispute. Payment releases automatically after ${s.autoReleaseHours} hours.`, href: `/account/jobs/${jobId}` });
}

/** Customer confirms (or auto-release): charge any balance, release payments, schedule payout. */
export async function completeJob(jobId: string, by: User | "system") {
  const job = await loadJob(jobId);
  if (by !== "system") assertCustomer(job, by);
  if (job.status !== "in_progress" && !(job.status === "paid" && by !== "system")) throw new ActionError("This job can't be completed yet");
  const s = await getSettings();
  const paid = await db.select().from(pay).where(eq(pay.jobId, jobId));
  const total = job.amount! + job.serviceFee;
  const fee = Math.round(job.amount! * (job.commissionRate ?? s.commission.basic));
  if (job.payMode === "deposit" && !paid.some((p) => p.kind === "balance")) {
    const dep = paid.find((p) => p.kind === "deposit")!;
    const res = await payments.chargeSaved({ amount: total - dep.amount, last4: dep.cardLast4, description: `Balance for job #${job.number}` });
    if (!res.ok) throw new ActionError("We couldn't take the balance payment. Update your card and try again.");
    await db.insert(pay).values({ jobId, kind: "balance", amount: total - dep.amount, platformFee: fee - dep.platformFee, cardBrand: res.brand, cardLast4: res.last4, reference: res.reference, status: "held" });
  }
  const now = new Date();
  await db.update(pay).set({ status: "released" }).where(and(eq(pay.jobId, jobId), eq(pay.status, "held")));
  await db.insert(payouts).values({ providerId: job.providerId!, jobId, amount: job.amount! - fee, scheduledFor: nextMonday() });
  await db.update(jobs).set({ status: "payout_released", completedAt: now, releasedAt: now, providerFinishedAt: job.providerFinishedAt ?? now }).where(eq(jobs.id, jobId));
  await systemMessage(jobId, by === "system" ? `Payment released automatically after ${s.autoReleaseHours} hours` : "Job marked complete. Payment released to the pro.");
  await notify(job.providerId!, { type: "payout", title: `Payment released: ${job.title}`, body: `${gbp2(job.amount! - fee)} will be paid out on ${nextMonday().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}.`, href: "/pro/earnings" });
  const pro = await db.query.providers.findFirst({ where: eq(providers.userId, job.providerId!) });
  await notify(job.customerId, { type: "review", title: `How did ${pro?.businessName} do?`, body: `Leave a review for ${job.title}.`, href: `/account/jobs/${jobId}/review` });
  await recomputeProviderStats(db, job.providerId!);
}

export async function autoReleaseDue() {
  const s = await getSettings();
  const due = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(eq(jobs.status, "in_progress"), sql`${jobs.providerFinishedAt} < now() - make_interval(hours => ${s.autoReleaseHours})`));
  for (const j of due) await completeJob(j.id, "system");
  return due.length;
}

export async function cancelJob(customer: User, jobId: string) {
  const job = await loadJob(jobId);
  assertCustomer(job, customer);
  if (["requested", "quoted"].includes(job.status)) {
    await db.update(jobs).set({ status: "cancelled", cancelledAt: new Date() }).where(eq(jobs.id, jobId));
    await db.update(quotes).set({ status: "declined" }).where(and(eq(quotes.jobId, jobId), eq(quotes.status, "pending")));
    return;
  }
  if (job.status === "accepted") {
    await db.update(jobs).set({ status: "cancelled", cancelledAt: new Date() }).where(eq(jobs.id, jobId));
    if (job.providerId) await notify(job.providerId, { type: "job", title: `Cancelled: ${job.title}`, body: `${customer.name} cancelled before paying.` });
    return;
  }
  if (job.status !== "paid") throw new ActionError("This job can't be cancelled now. Open a dispute if something went wrong.");
  if (job.scheduledAt && job.scheduledAt.getTime() - Date.now() < 48 * 3600_000) throw new ActionError("Free cancellation ends 48 hours before the booking. Message the pro or contact support.");
  await refundJob(jobId, null, "Cancelled by customer more than 48 hours before", customer.id);
  await db.update(jobs).set({ status: "cancelled", cancelledAt: new Date() }).where(eq(jobs.id, jobId));
  await systemMessage(jobId, "Booking cancelled and refunded in full");
  if (job.providerId) await notify(job.providerId, { type: "job", title: `Cancelled: ${job.title}`, body: `${customer.name} cancelled. The slot is free again.`, href: `/pro/jobs/${jobId}` });
}

/** Refund held money. amount=null refunds everything. Returns refunded pence. */
export async function refundJob(jobId: string, amount: number | null, reason: string, by: string) {
  const rows = await db.select().from(pay).where(and(eq(pay.jobId, jobId), inArray(pay.status, ["held", "released"])));
  const total = rows.reduce((s, p) => s + p.amount - p.refundedAmount, 0);
  const want = amount == null ? total : Math.min(amount, total);
  let left = want;
  for (const p of rows) {
    if (left <= 0) break;
    const avail = p.amount - p.refundedAmount;
    const take = Math.min(avail, left);
    await payments.refund({ reference: p.reference, amount: take });
    await db.update(pay).set({ refundedAmount: p.refundedAmount + take, status: take === avail ? "refunded" : "partially_refunded" }).where(eq(pay.id, p.id));
    left -= take;
  }
  if (want > 0) await db.insert(refunds).values({ jobId, amount: want, reason, createdBy: by });
  const job = await loadJob(jobId);
  if (want > 0) await notify(job.customerId, { type: "refund", title: `Refund of ${gbp2(want)}`, body: `${reason}. It can take 3–5 working days to reach your card.`, href: `/account/jobs/${jobId}` });
  return want;
}

/* ---------- Disputes ---------- */

export async function openDispute(customer: User, jobId: string, input: { reason: string; details: string; evidence: string[] }) {
  const job = await loadJob(jobId);
  assertCustomer(job, customer);
  if (!["paid", "in_progress"].includes(job.status)) throw new ActionError("Disputes can be opened while the payment is still held");
  await db.insert(disputes).values({ jobId, openedBy: customer.id, reason: input.reason, details: input.details, evidence: input.evidence });
  await db.update(jobs).set({ status: "disputed", statusBeforeDispute: job.status }).where(eq(jobs.id, jobId));
  await systemMessage(jobId, "Dispute opened. Payment is on hold while Handly reviews it.");
  if (job.providerId) await notify(job.providerId, { type: "dispute", title: `Dispute opened: ${job.title}`, body: "Reply with your side of the story so we can resolve it quickly.", href: `/pro/jobs/${jobId}` });
  const admins = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.role, "admin"));
  for (const a of admins) await notify(a.id, { type: "dispute", title: `New dispute: ${job.title}`, body: input.reason, href: "/admin/disputes" });
}

export async function respondDispute(provider: User, jobId: string, response: string) {
  const job = await loadJob(jobId);
  assertProvider(job, provider);
  await db.update(disputes).set({ providerResponse: response }).where(and(eq(disputes.jobId, jobId), eq(disputes.status, "open")));
}

export async function resolveDispute(admin: User, disputeId: string, input: { resolution: "refund" | "partial" | "release"; refundAmount?: number; note: string }) {
  const d = await db.query.disputes.findFirst({ where: eq(disputes.id, disputeId) });
  if (!d || d.status !== "open") throw new ActionError("Dispute already resolved");
  const job = await loadJob(d.jobId);
  const total = job.amount! + job.serviceFee;
  const s = await getSettings();
  const rate = job.commissionRate ?? s.commission.basic;
  let refunded = 0;
  if (input.resolution === "refund") {
    refunded = await refundJob(job.id, null, "Dispute resolved with a full refund", admin.id);
    await db.update(jobs).set({ status: "refunded", cancelledAt: new Date() }).where(eq(jobs.id, job.id));
  } else {
    if (input.resolution === "partial") refunded = await refundJob(job.id, Math.min(input.refundAmount ?? 0, total), "Dispute resolved with a partial refund", admin.id);
    const workValue = Math.max(0, job.amount! - refunded);
    const fee = Math.round(workValue * rate);
    await db.update(pay).set({ status: "released" }).where(and(eq(pay.jobId, job.id), eq(pay.status, "held")));
    if (workValue > 0) await db.insert(payouts).values({ providerId: job.providerId!, jobId: job.id, amount: workValue - fee, scheduledFor: nextMonday() });
    const now = new Date();
    await db.update(jobs).set({ status: "payout_released", completedAt: now, releasedAt: now }).where(eq(jobs.id, job.id));
    await notify(job.providerId!, { type: "payout", title: `Dispute resolved: ${job.title}`, body: `${gbp2(workValue - fee)} released to you. ${input.note}`, href: `/pro/jobs/${job.id}` });
  }
  await db.update(disputes).set({ status: "resolved", resolution: input.resolution, refundAmount: refunded, resolutionNote: input.note, resolvedBy: admin.id, resolvedAt: new Date() }).where(eq(disputes.id, d.id));
  await systemMessage(job.id, `Dispute resolved by Handly: ${input.resolution === "refund" ? "full refund" : input.resolution === "partial" ? `${gbp2(refunded)} refunded, rest released to the pro` : "payment released to the pro"}`);
  await notify(job.customerId, { type: "dispute", title: `Dispute resolved: ${job.title}`, body: input.note, href: `/account/jobs/${job.id}` });
  if (job.providerId) await recomputeProviderStats(db, job.providerId);
  return refunded;
}

/* ---------- Reviews and messages ---------- */

export async function postReview(customer: User, jobId: string, input: { rating: number; quality: number; punctuality: number; value: number; text: string; photos: string[] }) {
  const job = await loadJob(jobId);
  assertCustomer(job, customer);
  if (!["completed", "payout_released"].includes(job.status)) throw new ActionError("You can review once the job is complete");
  const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));
  await db.insert(reviews).values({
    jobId, providerId: job.providerId!, customerId: customer.id, rating: clamp(input.rating), quality: clamp(input.quality), punctuality: clamp(input.punctuality), value: clamp(input.value), text: input.text, photos: input.photos,
  });
  await db.update(jobs).set({ status: "reviewed" }).where(eq(jobs.id, jobId));
  await recomputeProviderStats(db, job.providerId!);
  await notify(job.providerId!, { type: "review", title: `New ${clamp(input.rating)}-star review`, body: `${customer.name.split(" ")[0]}: "${input.text.slice(0, 80)}${input.text.length > 80 ? "…" : ""}"`, href: "/pro/reviews" });
}

export async function replyReview(provider: User, reviewId: string, reply: string) {
  const r = await db.query.reviews.findFirst({ where: eq(reviews.id, reviewId) });
  if (!r || r.providerId !== provider.id) throw new ActionError("Review not found");
  if (r.providerReply) throw new ActionError("You've already replied to this review");
  await db.update(reviews).set({ providerReply: reply, repliedAt: new Date() }).where(eq(reviews.id, reviewId));
}

export async function sendMessage(user: User, jobId: string, body: string, imageUrl?: string | null) {
  const job = await loadJob(jobId);
  const isCustomer = job.customerId === user.id;
  const isProvider = job.providerId === user.id;
  let invited = false;
  if (!isCustomer && !isProvider && user.role === "provider") {
    invited = !!(await db.query.jobInvites.findFirst({ where: and(eq(jobInvites.jobId, jobId), eq(jobInvites.providerId, user.id)) }));
  }
  if (!isCustomer && !isProvider && !invited && user.role !== "admin") throw new ActionError("You can't message on this job");
  if (!body.trim() && !imageUrl) return;
  await db.insert(messages).values({ jobId, senderId: user.id, body: body.trim().slice(0, 2000), imageUrl: imageUrl ?? null });
  const to = isCustomer ? job.providerId : job.customerId;
  if (to) {
    const recent = await db.query.notifications.findFirst({ where: and(eq(schema.notifications.userId, to), eq(schema.notifications.type, "message"), sql`${schema.notifications.href} like ${"%" + jobId + "%"}`, sql`${schema.notifications.readAt} is null`) });
    if (!recent)
      await notify(to, { type: "message", title: `New message from ${user.name.split(" ")[0]}`, body: body.slice(0, 90) || "Sent a photo", href: isCustomer ? `/pro/jobs/${jobId}` : `/account/jobs/${jobId}` });
  }
}
