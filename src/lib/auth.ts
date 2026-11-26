import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { signSession, verifySession, SESSION_COOKIE, type Role } from "./session";

export async function getSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function currentUser() {
  const s = await getSession();
  if (!s) return null;
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, s.uid) });
  if (!u || u.suspended) return null;
  return u;
}

export async function requireUser(role?: Role) {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (role && u.role !== role) redirect(homeFor(u.role));
  return u;
}

export async function requireProvider() {
  const u = await requireUser("provider");
  const p = await db.query.providers.findFirst({ where: eq(schema.providers.userId, u.id) });
  if (!p) redirect("/login");
  return { user: u, provider: p };
}

export function homeFor(role: Role) {
  return role === "admin" ? "/admin" : role === "provider" ? "/pro" : "/account";
}

export async function startSession(uid: string, role: Role, remember = true) {
  const token = await signSession({ uid, role });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: remember ? 60 * 60 * 24 * 30 : undefined,
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
