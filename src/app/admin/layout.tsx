import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { Sidebar, type NavItem } from "@/components/sidebar";
import { logoutAction } from "@/app/(auth)/actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("admin");
  const [pending] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.providers).where(eq(schema.providers.verificationStatus, "pending"));
  const [open] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.disputes).where(eq(schema.disputes.status, "open"));
  const items: NavItem[] = [
    { href: "/admin", label: "Overview", icon: "BarChart3", exact: true },
    { href: "/admin/users", label: "Users", icon: "Users" },
    { href: "/admin/verification", label: "Verification", icon: "ShieldCheck", badge: pending?.n },
    { href: "/admin/jobs", label: "Jobs", icon: "Briefcase" },
    { href: "/admin/disputes", label: "Disputes", icon: "AlertTriangle", badge: open?.n },
    { href: "/admin/payouts", label: "Payouts", icon: "Landmark" },
    { href: "/admin/categories", label: "Categories", icon: "Grid2x2" },
    { href: "/admin/commission", label: "Commission & plans", icon: "Percent" },
    { href: "/admin/reports", label: "Reports", icon: "BarChart3" },
  ];
  return (
    <div className="min-h-screen bg-mist lg:flex">
      <Sidebar items={items} label="Admin" who={user.name} sub="Operations admin" hue={user.avatarHue} home="/admin" logout={logoutAction} />
      <main className="min-w-0 flex-1 px-5 pb-12 pt-6 sm:px-8">{children}</main>
    </div>
  );
}
