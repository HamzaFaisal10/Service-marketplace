import Link from "next/link";
import { Bell } from "lucide-react";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser, homeFor } from "@/lib/auth";
import { Avatar, Logo, btn, cx } from "./ui";
import { MobileMenu } from "./mobile-menu";
import { logoutAction } from "@/app/(auth)/actions";

export async function SiteHeader({ active }: { active?: string }) {
  const user = await currentUser();
  let unread = 0;
  if (user) {
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(schema.notifications)
      .where(and(eq(schema.notifications.userId, user.id), isNull(schema.notifications.readAt)));
    unread = row?.n ?? 0;
  }
  const customer = user?.role === "customer";
  const links = customer
    ? [
        { href: "/search", label: "Find a pro" },
        { href: "/post-job", label: "Post a job" },
        { href: "/account", label: "My jobs" },
        { href: "/account/saved", label: "Saved" },
      ]
    : [
        { href: "/search", label: "Find a pro" },
        { href: "/post-job", label: "Post a job" },
        { href: "/how-it-works", label: "How it works" },
        { href: "/become-a-pro", label: "Become a pro" },
      ];
  const notifHref = user ? (user.role === "customer" ? "/account/notifications" : user.role === "provider" ? "/pro/notifications" : "/admin") : "/login";

  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1376px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8 lg:px-12">
        <Logo />
        <nav className="hidden items-center gap-7 text-[15px] font-medium lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={cx("hover:text-brand", active === l.label ? "font-bold text-brand" : "text-ink")}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link href={notifHref} aria-label={`Notifications, ${unread} unread`} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line text-ink hover:bg-mist">
                <Bell size={20} aria-hidden="true" />
                {unread > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-danger" />}
              </Link>
              <Link href={homeFor(user.role)} className="hidden items-center gap-2.5 rounded-xl px-2 py-1.5 font-semibold hover:bg-mist sm:flex">
                <Avatar name={user.name} hue={user.avatarHue} size={36} />
                {user.name}
              </Link>
              <form action={logoutAction} className="hidden sm:block">
                <button className="px-2 text-sm font-semibold text-muted hover:text-ink">Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden px-3 py-2.5 font-semibold text-ink sm:inline">
                Log in
              </Link>
              <Link href="/signup" className={btn({ size: "sm", className: "hidden sm:inline-flex" })}>
                Sign up
              </Link>
            </>
          )}
          <MobileMenu links={links} signedIn={!!user} />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-ink px-5 py-12 text-[14px] text-[#A9BDB4] sm:px-12">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8">
        <div className="flex flex-wrap justify-between gap-8">
          <div className="flex max-w-xs flex-col gap-3">
            <Logo dark />
            <p>Trusted local pros for homes in Leeds, Manchester and Birmingham.</p>
          </div>
          <div className="flex flex-wrap gap-14">
            <div className="flex flex-col gap-2.5">
              <b className="text-white">Customers</b>
              <Link href="/search" className="hover:text-white">Find a pro</Link>
              <Link href="/post-job" className="hover:text-white">Post a job</Link>
              <Link href="/how-it-works" className="hover:text-white">How it works</Link>
            </div>
            <div className="flex flex-col gap-2.5">
              <b className="text-white">Pros</b>
              <Link href="/become-a-pro" className="hover:text-white">Become a pro</Link>
              <Link href="/pricing" className="hover:text-white">Pricing for pros</Link>
              <Link href="/login" className="hover:text-white">Pro log in</Link>
            </div>
            <div className="flex flex-col gap-2.5">
              <b className="text-white">Handly</b>
              <Link href="/help" className="hover:text-white">Help centre</Link>
              <Link href="/privacy" className="hover:text-white">Privacy</Link>
              <Link href="/terms" className="hover:text-white">Terms</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 pt-6">© {new Date().getFullYear()} Handly · Leeds · Manchester · Birmingham</div>
      </div>
    </footer>
  );
}
