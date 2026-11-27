import Link from "next/link";
import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { BadgeCheck, CalendarDays, Inbox, PoundSterling } from "lucide-react";
import { db } from "@/db";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { btn } from "@/components/ui";
import { gbp } from "@/lib/format";

export const metadata: Metadata = { title: "Become a pro" };

export default async function BecomeAPro() {
  const [row] = await db.execute<{ jobs: number; avg: number }>(sql`
    select count(*)::int as jobs, coalesce(avg(amount), 0)::int as avg from jobs
    where status in ('completed','payout_released','reviewed') and completed_at > now() - interval '90 days'`);
  return (
    <>
      <SiteHeader active="Become a pro" />
      <section className="bg-brand px-5 py-16 text-white sm:px-12">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-5">
          <h1 className="max-w-3xl font-display text-4xl font-extrabold leading-tight sm:text-[56px]">More local jobs. Paid every Monday.</h1>
          <p className="max-w-2xl text-lg text-[#D4EBE1]">
            Join Handly free. Get matched with customers who cover your postcode, send quotes from your phone, and get paid straight to your bank after each job.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/signup?role=pro" className={btn({ variant: "accent", size: "lg" })}>Create a pro account</Link>
            <Link href="/pricing" className="inline-flex min-h-14 items-center rounded-xl border-[1.5px] border-[#6FB39A] px-6 font-semibold text-white">See pricing</Link>
          </div>
          {row && row.jobs > 0 && (
            <p className="text-[15px] text-[#D4EBE1]">
              {row.jobs} jobs completed on Handly in the last 90 days, average job value {gbp(row.avg)}.
            </p>
          )}
        </div>
      </section>
      <div className="mx-auto grid max-w-[1100px] gap-5 px-5 py-14 sm:grid-cols-2 sm:px-12">
        {[
          { I: Inbox, t: "Jobs that fit you", b: "You only see requests in your categories and inside the radius you set." },
          { I: BadgeCheck, t: "A badge customers trust", b: "Upload your ID and insurance once. When we approve you, the Verified badge goes on your profile." },
          { I: CalendarDays, t: "Your hours, your calendar", b: "Set weekly hours and days off. Customers can only book slots you're free." },
          { I: PoundSterling, t: "No chasing payments", b: "Customers pay up front. Handly releases the money when the job is done and pays out every Monday." },
        ].map(({ I, t, b }) => (
          <div key={t} className="flex flex-col gap-2.5 rounded-2xl border border-line p-6">
            <I size={26} className="text-brand" aria-hidden="true" />
            <b className="text-lg">{t}</b>
            <p className="leading-relaxed text-[#33443D]">{b}</p>
          </div>
        ))}
      </div>
      <div className="mx-auto max-w-[1100px] px-5 pb-16 sm:px-12">
        <div className="flex flex-col gap-4 rounded-3xl bg-mist p-8">
          <h2 className="font-display text-3xl font-bold">Getting verified takes about 10 minutes</h2>
          <ol className="grid gap-3 sm:grid-cols-5">
            {["Business details", "Services and prices", "Service area and hours", "ID and insurance", "Payouts and plan"].map((s, i) => (
              <li key={s} className="rounded-xl bg-white p-4">
                <span className="font-display text-2xl font-extrabold text-brand">{i + 1}</span>
                <b className="block">{s}</b>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
