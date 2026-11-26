import { and, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { Sidebar, type NavItem } from "@/components/sidebar";
import { logoutAction } from "@/app/(auth)/actions";

export default async function ProLayout({ children }: { children: React.ReactNode }) {
  const { user, provider } = await requireProvider();
  const [req] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.jobInvites)
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.jobInvites.jobId))
    .where(
      and(
        eq(schema.jobInvites.providerId, provider.userId),
        eq(schema.jobInvites.dismissed, false),
        sql`${schema.jobs.status} in ('requested','quoted')`,
        sql`not exists (select 1 from quotes q where q.job_id = ${schema.jobs.id} and q.provider_id = ${provider.userId})`,
      ),
    );
  const [unread] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.notifications)
    .where(and(eq(schema.notifications.userId, user.id), isNull(schema.notifications.readAt)));

  const onboarding = provider.verificationStatus !== "approved";
  const items: NavItem[] = [
    ...(onboarding ? [{ href: "/pro/onboarding", label: "Get verified", icon: "ShieldCheck" as const }] : []),
    { href: "/pro", label: "Dashboard", icon: "Home", exact: true },
    { href: "/pro/requests", label: "Job requests", icon: "Inbox", badge: req?.n },
    { href: "/pro/jobs", label: "Jobs", icon: "Briefcase" },
    { href: "/pro/calendar", label: "Calendar", icon: "CalendarDays" },
    { href: "/pro/earnings", label: "Earnings", icon: "PoundSterling" },
    { href: "/pro/services", label: "Services", icon: "Wrench" },
    { href: "/pro/availability", label: "Availability", icon: "Clock" },
    { href: "/pro/reviews", label: "Reviews", icon: "Star" },
    { href: "/pro/plan", label: "Plan & billing", icon: "CreditCard" },
    { href: "/pro/notifications", label: "Notifications", icon: "Bell", badge: unread?.n },
    { href: "/pro/settings", label: "Profile & settings", icon: "Settings" },
  ];
  const sub = `${provider.plan === "pro" ? "Pro plan" : "Basic plan"} · ${provider.verificationStatus === "approved" ? "Verified" : provider.verificationStatus === "pending" ? "In review" : provider.verificationStatus === "rejected" ? "Action needed" : "Not verified"}`;
  return (
    <div className="min-h-screen bg-mist lg:flex">
      <Sidebar items={items} label="Pro workspace" who={provider.businessName} sub={sub} hue={provider.hue} home="/pro" logout={logoutAction} />
      <main className="min-w-0 flex-1 px-5 pb-12 pt-6 sm:px-9">{children}</main>
    </div>
  );
}
