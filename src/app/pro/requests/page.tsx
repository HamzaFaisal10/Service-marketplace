import Link from "next/link";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { providerRequests } from "@/lib/pro-queries";
import { getSettings } from "@/lib/settings";
import { distanceKm } from "@/lib/geo";
import { Photo } from "@/components/art";
import { Empty, PageTitle, Pill, cx } from "@/components/ui";
import { gbp, gbp2, jobRef, timeAgo } from "@/lib/format";
import { dismissRequestAction, withdrawQuoteAction } from "../actions";
import { QuoteForm } from "./quote-form";

export const metadata: Metadata = { title: "Job requests" };

export default async function Requests({ searchParams }: { searchParams: Promise<{ tab?: string; job?: string }> }) {
  const { tab = "new", job: jobParam } = await searchParams;
  const { user, provider } = await requireProvider();
  const all = await providerRequests(user.id);
  const groups = {
    new: all.filter((r) => ["requested", "quoted"].includes(r.j.status) && !r.myQuote),
    quoted: all.filter((r) => r.myQuote?.status === "pending" && ["requested", "quoted"].includes(r.j.status)),
    won: all.filter((r) => r.myQuote?.status === "accepted"),
    lost: all.filter((r) => r.myQuote && ["declined", "withdrawn", "expired"].includes(r.myQuote.status)),
  };
  const list = groups[tab as keyof typeof groups] ?? groups.new;
  const sel = list.find((r) => r.j.id === jobParam) ?? list[0];
  const s = await getSettings();
  const rate = s.commission[provider.plan];
  const cat = sel ? await db.query.categories.findFirst({ where: eq(schema.categories.id, sel.j.categoryId) }) : null;
  const tabs = [
    ["new", "New"],
    ["quoted", "Quoted"],
    ["won", "Won"],
    ["lost", "Not chosen"],
  ] as const;
  return (
    <div className="flex flex-col gap-[18px]">
      <PageTitle title="Job requests">
        <div role="tablist" className="flex gap-1 rounded-xl bg-white p-1 text-sm">
          {tabs.map(([k, l]) => (
            <Link key={k} role="tab" aria-selected={tab === k} href={`/pro/requests?tab=${k}`} className={cx("rounded-[9px] px-3.5 py-2 font-semibold", tab === k ? "bg-ink text-white" : "text-ink")}>
              {l} ({groups[k].length})
            </Link>
          ))}
        </div>
      </PageTitle>
      {provider.verificationStatus !== "approved" && <p className="rounded-2xl bg-amber-50 px-5 py-3 text-sm font-semibold text-amber-800">You&apos;ll start receiving requests once your verification is approved.</p>}
      {!sel ? (
        <Empty title={tab === "new" ? "No new requests" : "Nothing here yet"} body="Requests from customers in your categories and service area appear here as soon as they're posted." />
      ) : (
        <div className="flex flex-wrap items-start gap-[18px]">
          <div className="flex min-w-0 max-w-[380px] flex-[1_1_300px] flex-col gap-2.5">
            {list.map((r) => {
              const dist = provider.lat != null && r.j.lat != null ? distanceKm({ lat: provider.lat, lng: provider.lng! }, { lat: r.j.lat, lng: r.j.lng! }) : null;
              const on = r.j.id === sel.j.id;
              return (
                <Link key={r.j.id} href={`/pro/requests?tab=${tab}&job=${r.j.id}`} className={cx("flex flex-col gap-1.5 rounded-2xl bg-white p-4 text-ink", on ? "border-2 border-brand" : "border border-line")}>
                  <span className="flex justify-between gap-2">
                    <b>{r.j.title}</b>
                    {r.myQuote && <b className="text-sm">{gbp(r.myQuote.amount)}</b>}
                  </span>
                  <span className="text-[13px] text-muted">
                    {r.j.area}
                    {dist != null ? ` · ${dist.toFixed(1)} km` : ""} · {r.j.budgetMin ? `${gbp(r.j.budgetMin)} – ${gbp(r.j.budgetMax)}` : "no budget"}
                  </span>
                  <span className="text-xs text-muted">
                    Posted {timeAgo(r.j.createdAt)} · {r.quoteCount} quote{r.quoteCount === 1 ? "" : "s"} so far
                  </span>
                </Link>
              );
            })}
          </div>
          <section className="flex min-w-0 flex-[999_1_420px] flex-col gap-[18px] rounded-[18px] bg-white p-6">
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] text-muted">
                Request {jobRef(sel.j.number)} · {cat?.name}
              </span>
              <h2 className="font-display text-[26px] font-bold">{sel.j.title}</h2>
              <span className="text-sm text-muted">
                {sel.customer.split(" ")[0]} {sel.customer.split(" ")[1]?.[0]}. · {sel.j.area}, {sel.j.postcode.split(" ")[0]} · wants it {sel.j.preferredDate?.toLowerCase()}
              </span>
            </div>
            {Object.keys(sel.j.details).length > 0 && (
              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {Object.entries(sel.j.details).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-mist p-3">
                    <dt className="text-xs text-muted">{cat?.fieldSchema.find((f) => f.key === k)?.label ?? k}</dt>
                    <dd className="mt-0.5 font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="leading-relaxed text-[#33443D]">{sel.j.description}</p>
            {sel.j.photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {sel.j.photos.map((p, i) => (
                  <span key={i} className="block h-[70px] w-[90px] overflow-hidden rounded-[10px]">
                    <Photo src={p} slug={cat?.slug} alt={`Customer photo ${i + 1}`} />
                  </span>
                ))}
              </div>
            )}
            {sel.myQuote?.status === "accepted" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-green-50 p-4">
                <b className="text-green-800">You won this job at {gbp2(sel.myQuote.amount)}</b>
                <Link href={`/pro/jobs/${sel.j.id}`} className="font-bold text-brand">
                  Open job →
                </Link>
              </div>
            ) : sel.myQuote?.status === "pending" ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-blue-50 p-4 text-sm">
                  <Pill tone="blue">Quote sent</Pill>
                  <b>{gbp2(sel.myQuote.amount)}</b>
                  <span className="text-muted">You can update it below or withdraw it.</span>
                  <form action={withdrawQuoteAction} className="ml-auto">
                    <input type="hidden" name="quoteId" value={sel.myQuote.id} />
                    <button className="font-semibold text-red-700">Withdraw</button>
                  </form>
                </div>
                <QuoteForm jobId={sel.j.id} rate={rate} plan={provider.plan} initial={sel.myQuote.amount / 100} />
              </div>
            ) : ["requested", "quoted"].includes(sel.j.status) ? (
              <>
                <QuoteForm jobId={sel.j.id} rate={rate} plan={provider.plan} initial={sel.j.budgetMin ? Math.round((sel.j.budgetMin + (sel.j.budgetMax ?? sel.j.budgetMin)) / 200) : 75} />
                <form action={dismissRequestAction}>
                  <input type="hidden" name="jobId" value={sel.j.id} />
                  <button className="text-sm font-semibold text-muted hover:text-ink">Not for me, hide this request</button>
                </form>
              </>
            ) : (
              <p className="rounded-2xl bg-mist p-4 text-sm text-muted">The customer chose another pro for this job.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
