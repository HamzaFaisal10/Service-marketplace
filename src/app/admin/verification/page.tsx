import Link from "next/link";
import type { Metadata } from "next";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { Avatar, Empty, PageTitle, Pill, cx } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import { VerifyForm } from "./form";

export const metadata: Metadata = { title: "Verification" };

export default async function Verification({ searchParams }: { searchParams: Promise<{ id?: string; tab?: string }> }) {
  const q = await searchParams;
  const tab = q.tab === "decided" ? "decided" : "pending";
  const pros = await db
    .select({ p: schema.providers, u: schema.users })
    .from(schema.providers)
    .innerJoin(schema.users, eq(schema.users.id, schema.providers.userId))
    .where(tab === "pending" ? eq(schema.providers.verificationStatus, "pending") : inArray(schema.providers.verificationStatus, ["approved", "rejected"]))
    .orderBy(tab === "pending" ? asc(schema.providers.submittedAt) : desc(schema.providers.submittedAt))
    .limit(40);
  const sel = pros.find((x) => x.p.userId === q.id) ?? pros[0];
  const docs = sel ? await db.select().from(schema.verificationDocs).where(eq(schema.verificationDocs.providerId, sel.p.userId)) : [];
  const cats = sel
    ? await db.select({ name: schema.categories.name }).from(schema.providerCategories).innerJoin(schema.categories, eq(schema.categories.id, schema.providerCategories.categoryId)).where(eq(schema.providerCategories.providerId, sel.p.userId))
    : [];
  const svc = sel ? await db.select().from(schema.services).where(eq(schema.services.providerId, sel.p.userId)) : [];
  const label = { id: "Photo ID", insurance: "Public liability insurance", certificate: "Trade certificate" } as const;
  return (
    <div className="flex flex-col gap-4">
      <PageTitle title="Verification queue" eyebrow={tab === "pending" ? `${pros.length} waiting` : "Recently decided"}>
        <div className="flex gap-1 rounded-xl bg-white p-1 text-sm font-semibold">
          <Link href="/admin/verification" className={cx("rounded-lg px-3 py-2", tab === "pending" ? "bg-ink text-white" : "")}>
            Pending
          </Link>
          <Link href="/admin/verification?tab=decided" className={cx("rounded-lg px-3 py-2", tab === "decided" ? "bg-ink text-white" : "")}>
            Decided
          </Link>
        </div>
      </PageTitle>
      {!sel ? (
        <Empty title="Queue clear" body="New pros appear here as soon as they submit their documents." />
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <section className="min-w-0 max-w-[420px] flex-[1_1_320px] overflow-hidden rounded-2xl bg-white">
            {pros.map(({ p }) => (
              <Link key={p.userId} href={`/admin/verification?tab=${tab}&id=${p.userId}`} className={cx("flex items-center gap-3 border-b border-mist px-4 py-3 text-ink last:border-0", p.userId === sel.p.userId && "border-l-[3px] border-l-violet-600 bg-violet-50")}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <b className="truncate text-sm">{p.businessName}</b>
                  <span className="text-xs text-muted">
                    {p.area}, {p.basePostcode?.split(" ")[0]}
                  </span>
                </span>
                {tab === "pending" ? <span className="text-xs text-muted">{timeAgo(p.submittedAt)}</span> : <Pill tone={p.verificationStatus === "approved" ? "green" : "red"}>{p.verificationStatus}</Pill>}
              </Link>
            ))}
          </section>
          <section className="flex min-w-0 flex-[999_1_480px] flex-col gap-4 rounded-2xl bg-white p-[22px]">
            <div className="flex flex-wrap items-center gap-3.5">
              <Avatar name={sel.p.businessName} hue={sel.p.hue} size={52} square />
              <div className="flex flex-1 flex-col">
                <b className="text-[19px]">{sel.p.businessName}</b>
                <span className="text-[13px] text-muted">
                  {sel.u.name} · {sel.p.businessType} · {sel.p.yearsTrading} years trading · submitted {timeAgo(sel.p.submittedAt)}
                </span>
              </div>
              <Link href={`/pros/${sel.p.slug}`} className="text-sm font-semibold text-brand">
                Preview profile
              </Link>
            </div>
            <div className="grid gap-2 text-sm sm:grid-cols-3">
              <div className="rounded-xl bg-mist p-3">
                <span className="text-xs text-muted">Categories</span>
                <b className="block">{cats.map((c) => c.name).join(", ") || "—"}</b>
              </div>
              <div className="rounded-xl bg-mist p-3">
                <span className="text-xs text-muted">Area</span>
                <b className="block">
                  {sel.p.basePostcode} · {sel.p.serviceRadiusKm} km
                </b>
              </div>
              <div className="rounded-xl bg-mist p-3">
                <span className="text-xs text-muted">Services</span>
                <b className="block">{svc.length} listed</b>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#33443D]">{sel.p.bio}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {docs.map((d) => (
                <figure key={d.id} className="m-0 flex flex-col gap-2">
                  <a href={d.url} target="_blank" rel="noreferrer" className="flex h-[210px] items-center justify-center overflow-hidden rounded-xl bg-[#1F2F29] p-3">
                    {d.url.startsWith("data:application/pdf") || d.fileName.endsWith(".pdf") && !d.url.startsWith("/api/docs") ? (
                      <span className="text-sm font-semibold text-white">PDF · open to view</span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={d.url} alt={`${label[d.type]} uploaded by ${sel.p.businessName}`} className="max-h-full max-w-full rounded object-contain" />
                    )}
                  </a>
                  <figcaption className="flex items-center justify-between gap-2 text-[13px]">
                    <b>{label[d.type]}</b>
                    <span className="flex items-center gap-2 text-muted">
                      {d.fileName} <Pill tone={d.status === "approved" ? "green" : d.status === "rejected" ? "red" : "amber"}>{d.status}</Pill>
                    </span>
                  </figcaption>
                </figure>
              ))}
              {!docs.length && <p className="text-sm text-muted">No documents uploaded.</p>}
            </div>
            {sel.p.verificationStatus === "pending" ? (
              <VerifyForm providerId={sel.p.userId} payoutsConnected={sel.p.payoutConnected} hasInsurance={docs.some((d) => d.type === "insurance")} hasCert={docs.some((d) => d.type === "certificate")} />
            ) : (
              <p className={cx("rounded-xl px-4 py-3 text-sm", sel.p.verificationStatus === "approved" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800")}>
                {sel.p.verificationStatus === "approved" ? "Approved and live in search." : `Rejected: ${sel.p.rejectionNote}`}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
