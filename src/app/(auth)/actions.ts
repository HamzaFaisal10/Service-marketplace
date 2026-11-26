"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { endSession, homeFor, startSession } from "@/lib/auth";
import { geocode } from "@/lib/geo";
import { slugify } from "@/lib/format";
import { notify } from "@/lib/notify";
import { QUICK_ACCOUNTS } from "@/db/accounts";

export type FormState = { error?: string; ok?: string } | undefined;

function safeNext(next: unknown, fallback: string) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : fallback;
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return { error: "That email and password don't match. Try again or reset your password." };
  if (user.suspended) return { error: "This account has been suspended. Contact support@handly.co.uk." };
  await startSession(user.id, user.role, form.get("remember") === "on");
  const fallback = homeFor(user.role);
  const next = safeNext(form.get("next"), fallback);
  const allowed = next === fallback || !["/account", "/pro", "/admin"].some((p) => next.startsWith(p)) || next.startsWith(fallback);
  redirect(allowed ? next : fallback);
}

export async function quickLoginAction(form: FormData) {
  const role = String(form.get("role")) as keyof typeof QUICK_ACCOUNTS;
  const acct = QUICK_ACCOUNTS[role];
  if (!acct) return;
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, acct.email) });
  if (!user) redirect("/login?error=missing");
  await startSession(user.id, user.role);
  redirect(homeFor(user.role));
}

export async function logoutAction() {
  await endSession();
  redirect("/");
}

const signupSchema = z.object({
  role: z.enum(["customer", "provider"]),
  firstName: z.string().trim().min(1, "Enter your first name"),
  lastName: z.string().trim().min(1, "Enter your last name"),
  business: z.string().trim().optional(),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  postcode: z.string().trim().min(2, "Enter your postcode"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  referral: z.string().trim().optional(),
});

export async function signupAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  if (form.get("terms") !== "on") return { error: "Please accept the Terms and Privacy Policy." };
  if (d.role === "provider" && !d.business) return { error: "Enter your business name" };
  const exists = await db.query.users.findFirst({ where: eq(schema.users.email, d.email) });
  if (exists) return { error: "An account with this email already exists. Log in instead." };
  const place = await geocode(d.postcode);
  if (!place) return { error: "We couldn't find that postcode. Handly covers Leeds, Manchester and Birmingham." };

  const name = `${d.firstName} ${d.lastName}`;
  const [user] = await db
    .insert(schema.users)
    .values({
      role: d.role,
      name,
      email: d.email,
      passwordHash: await bcrypt.hash(d.password, 10),
      avatarHue: Math.floor(Math.random() * 360),
      postcode: place.postcode,
      lat: place.lat,
      lng: place.lng,
      city: place.city,
      referralCode: `${d.firstName.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 5)}${Math.floor(10 + Math.random() * 89)}`,
    })
    .returning();

  if (d.referral) {
    const ref = await db.query.users.findFirst({ where: eq(schema.users.referralCode, d.referral.toUpperCase()) });
    if (ref && ref.id !== user!.id) {
      await db.update(schema.users).set({ creditPence: sql`${schema.users.creditPence} + 1000` }).where(eq(schema.users.id, ref.id));
      await db.update(schema.users).set({ creditPence: 1000 }).where(eq(schema.users.id, user!.id));
      await notify(ref.id, { type: "referral", title: `${d.firstName} joined with your code`, body: "£10 credit has been added to your account." });
      await notify(user!.id, { type: "referral", title: "£10 welcome credit added", body: `Thanks for joining through ${ref.name.split(" ")[0]}'s invite.` });
    }
  }

  if (d.role === "provider") {
    let slug = slugify(d.business!);
    const clash = await db.query.providers.findFirst({ where: eq(schema.providers.slug, slug) });
    if (clash) slug = `${slug}-${Math.floor(Math.random() * 900 + 100)}`;
    await db.insert(schema.providers).values({
      userId: user!.id,
      slug,
      businessName: d.business!,
      basePostcode: place.postcode,
      area: place.area,
      city: place.city,
      lat: place.lat,
      lng: place.lng,
      hue: Math.floor(Math.random() * 360),
    });
    await notify(user!.id, { type: "welcome", title: "Welcome to Handly", body: "Finish your profile so we can verify your business.", href: "/pro/onboarding" });
  } else {
    await notify(user!.id, { type: "welcome", title: "Welcome to Handly", body: "Find a pro or post a job to get quotes.", href: "/search" });
  }
  await startSession(user!.id, user!.role);
  redirect(d.role === "provider" ? "/pro/onboarding" : safeNext(form.get("next"), "/account"));
}

export async function forgotPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@")) return { error: "Enter the email you signed up with." };
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  if (user) {
    const token = crypto.randomUUID().replace(/-/g, "");
    await db.insert(schema.passwordResets).values({ token, userId: user.id, expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
    // No email provider: the reset link goes to the server log so the owner can pass it on.
    console.info(`[password reset] ${email}: /reset-password?token=${token}`);
  }
  return { ok: "If that email has an account, we've sent a link to reset your password. It expires in 1 hour." };
}

export async function resetPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters" };
  const row = await db.query.passwordResets.findFirst({ where: eq(schema.passwordResets.token, token) });
  if (!row || row.expiresAt < new Date()) return { error: "This reset link has expired. Request a new one." };
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(password, 10) }).where(eq(schema.users.id, row.userId));
  await db.delete(schema.passwordResets).where(eq(schema.passwordResets.token, token));
  return { ok: "Password updated. You can log in now." };
}
