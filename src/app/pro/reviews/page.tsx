import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { Avatar, Empty, PageTitle, Stars } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { ReplyForm } from "../forms";

export const metadata: Metadata = { title: "Reviews" };

export default async function Reviews() {
  const { user, provider } = await requireProvider();
  const rows = await db
    .select({ r: schema.reviews, name: schema.users.name, hue: schema.users.avatarHue, title: schema.jobs.title })
    .from(schema.reviews)
    .innerJoin(schema.users, eq(schema.users.id, schema.reviews.customerId))
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.reviews.jobId))
    .where(eq(schema.reviews.providerId, user.id))
    .orderBy(desc(schema.reviews.createdAt));
  const avg = (k: "quality" | "punctuality" | "value") => (rows.length ? (rows.reduce((s, x) => s + x.r[k], 0) / rows.length).toFixed(1) : "—");
  return (
    <div className="flex max-w-[900px] flex-col gap-5">
      <PageTitle title="Reviews" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Overall", rows.length ? provider.ratingAvg.toFixed(1) : "—"], ["Quality", avg("quality")], ["Punctuality", avg("punctuality")], ["Value", avg("value")]].map(([l, v]) => (
          <div key={l} className="rounded-2xl bg-white p-4">
            <span className="text-[13px] text-muted">{l}</span>
            <b className="block font-display text-[28px]">{v}</b>
          </div>
        ))}
      </div>
      {rows.length === 0 ? (
        <Empty title="No reviews yet" body="Customers can review you after each completed job." />
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map(({ r, name, hue, title }) => (
            <article key={r.id} className="flex flex-col gap-2.5 rounded-2xl bg-white p-5">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={name} hue={hue} size={40} />
                <div className="flex flex-col">
                  <b>{name}</b>
                  <span className="text-[13px] text-muted">
                    {title} · {fmtDate(r.createdAt, "long")}
                  </span>
                </div>
                <Stars value={r.rating} className="ml-auto" />
              </div>
              <p className="leading-relaxed text-[#33443D]">{r.text}</p>
              {r.providerReply ? (
                <p className="rounded-xl bg-mist px-3.5 py-3 text-sm">
                  <b>Your reply</b> · {r.providerReply}
                </p>
              ) : (
                <ReplyForm reviewId={r.id} />
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
