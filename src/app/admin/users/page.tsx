import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { Avatar, PageTitle, Pill, cx } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { toggleSuspendAction } from "../actions";

export const metadata: Metadata = { title: "Users" };

export default async function Users({ searchParams }: { searchParams: Promise<{ role?: string; q?: string }> }) {
  const sp = await searchParams;
  const conds: SQL[] = [];
  if (sp.role && ["customer", "provider", "admin"].includes(sp.role)) conds.push(eq(schema.users.role, sp.role as "customer"));
  if (sp.q) conds.push(or(ilike(schema.users.name, `%${sp.q}%`), ilike(schema.users.email, `%${sp.q}%`))!);
  const rows = await db
    .select({ u: schema.users, biz: schema.providers.businessName, status: schema.providers.verificationStatus, slug: schema.providers.slug, jobs: sql<number>`(select count(*)::int from jobs j where j.customer_id = ${schema.users.id} or j.provider_id = ${schema.users.id})` })
    .from(schema.users)
    .leftJoin(schema.providers, eq(schema.providers.userId, schema.users.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(schema.users.createdAt))
    .limit(150);
  const tabs = [["", "Everyone"], ["customer", "Customers"], ["provider", "Pros"], ["admin", "Admins"]];
  return (
    <div className="flex flex-col gap-4">
      <PageTitle title="Users" eyebrow={`${rows.length} shown`} />
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl bg-white p-1 text-sm font-semibold">
          {tabs.map(([k, l]) => (
            <Link key={k} href={`/admin/users${k ? `?role=${k}` : ""}`} className={cx("rounded-lg px-3 py-2", (sp.role ?? "") === k && "bg-ink text-white")}>
              {l}
            </Link>
          ))}
        </div>
        <form action="/admin/users" className="flex flex-1 gap-2">
          {sp.role && <input type="hidden" name="role" value={sp.role} />}
          <input name="q" defaultValue={sp.q} placeholder="Search name or email" className="min-w-[220px] flex-1 rounded-xl border border-line-2 bg-white px-3.5 py-2.5" />
          <button className="rounded-xl bg-ink px-4 py-2.5 font-bold text-white">Search</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="text-[11px] uppercase tracking-wide text-muted">
            <tr className="border-b border-line">
              {["Name", "Role", "City", "Joined", "Jobs", "Status", ""].map((h) => (
                <th key={h} className="px-3 py-2.5">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ u, biz, status, slug, jobs }) => (
              <tr key={u.id} className={cx("border-b border-mist last:border-0", u.suspended && "opacity-60")}>
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2.5">
                    <Avatar name={biz ?? u.name} hue={u.avatarHue} size={34} />
                    <span className="flex flex-col">
                      {slug ? <Link href={`/pros/${slug}`} className="font-semibold text-ink hover:text-brand">{biz}</Link> : <b>{u.name}</b>}
                      <span className="text-xs text-muted">{biz ? `${u.name} · ` : ""}{u.email}</span>
                    </span>
                  </span>
                </td>
                <td className="px-3 py-2.5 capitalize">{u.role === "provider" ? "Pro" : u.role}</td>
                <td className="px-3 py-2.5">{u.city}</td>
                <td className="px-3 py-2.5">{fmtDate(u.createdAt, "long")}</td>
                <td className="px-3 py-2.5">{jobs}</td>
                <td className="px-3 py-2.5">
                  {u.suspended ? <Pill tone="red">Suspended</Pill> : status ? <Pill tone={status === "approved" ? "green" : status === "pending" ? "amber" : status === "rejected" ? "red" : "grey"}>{status}</Pill> : <Pill tone="green">Active</Pill>}
                </td>
                <td className="px-3 py-2.5 text-right">
                  {u.role !== "admin" && (
                    <form action={toggleSuspendAction}>
                      <input type="hidden" name="userId" value={u.id} />
                      <button className={cx("text-sm font-semibold", u.suspended ? "text-brand" : "text-red-700")}>{u.suspended ? "Reinstate" : "Suspend"}</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
