import { NextResponse, type NextRequest } from "next/server";
import { verifySession, SESSION_COOKIE } from "@/lib/session";

const AREAS: { prefix: string; role: "customer" | "provider" | "admin" }[] = [
  { prefix: "/account", role: "customer" },
  { prefix: "/pro", role: "provider" },
  { prefix: "/admin", role: "admin" },
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const area = AREAS.find((a) => pathname === a.prefix || pathname.startsWith(a.prefix + "/"));
  if (!area) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;
  if (!session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (session.role !== area.role) {
    const home = session.role === "admin" ? "/admin" : session.role === "provider" ? "/pro" : "/account";
    return NextResponse.redirect(new URL(home, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/pro/:path*", "/admin/:path*"],
};
