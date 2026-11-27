"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";

async function customerOrLogin(next: string) {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (u.role !== "customer") redirect(next);
  return u;
}

export async function toggleFavoriteAction(form: FormData) {
  const providerId = String(form.get("providerId"));
  const back = String(form.get("back") ?? "/");
  const u = await customerOrLogin(back);
  const exists = await db.query.favorites.findFirst({ where: and(eq(schema.favorites.userId, u.id), eq(schema.favorites.providerId, providerId)) });
  if (exists) await db.delete(schema.favorites).where(and(eq(schema.favorites.userId, u.id), eq(schema.favorites.providerId, providerId)));
  else await db.insert(schema.favorites).values({ userId: u.id, providerId });
  revalidatePath(back);
}

export async function saveSearchAction(form: FormData) {
  const query = String(form.get("query") ?? "");
  const label = String(form.get("label") ?? "Saved search").slice(0, 120);
  const u = await customerOrLogin(`/search?${query}`);
  const dup = await db.query.savedSearches.findFirst({ where: and(eq(schema.savedSearches.userId, u.id), eq(schema.savedSearches.query, query)) });
  if (!dup) await db.insert(schema.savedSearches).values({ userId: u.id, label, query });
  redirect(`/search?${query}${query ? "&" : ""}saved=1`);
}
