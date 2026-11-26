import { SignJWT, jwtVerify } from "jose";

export type Role = "customer" | "provider" | "admin";
export const SESSION_COOKIE = "handly_session";

function key() {
  const secret = process.env.AUTH_SECRET || "dev-only-secret-change-me-in-production-please";
  return new TextEncoder().encode(secret);
}

export async function signSession(p: { uid: string; role: Role }) {
  return new SignJWT({ role: p.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.uid)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key());
}

export async function verifySession(token: string): Promise<{ uid: string; role: Role } | null> {
  try {
    const { payload } = await jwtVerify(token, key());
    if (!payload.sub) return null;
    return { uid: payload.sub, role: payload.role as Role };
  } catch {
    return null;
  }
}
