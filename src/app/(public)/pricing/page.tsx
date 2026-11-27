import Link from "next/link";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { btn, cx } from "@/components/ui";
import { getSettings } from "@/lib/settings";
import { gbp } from "@/lib/format";

export const metadata: Metadata = { title: "Pricing for pros" };

export default async function Pricing() {
  const s = await getSettings();
  const plans = [
    {
      name: "Basic",
      price: "Free",
      sub: "No monthly fee",
      rate: s.commission.basic,
      features: ["Profile and Verified badge", "Unlimited quotes", "Weekly payouts", "Job chat and calendar"],
      cta: "Join free",
      featured: false,
    },
    {
      name: "Pro",
      price: `${gbp(s.proPlanPrice)}/month`,
      sub: "Cancel any time",
      rate: s.commission.pro,
      features: ["Everything in Basic", "Lower commission on every job", "Featured tag and higher placement in search", "Priority support"],
      cta: "Join and upgrade",
      featured: true,
    },
  ];
  const example = 20000;
  return (
    <>
      <SiteHeader />
      <div className="mx-auto flex max-w-[1000px] flex-col gap-10 px-5 py-14 sm:px-12">
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Simple pricing for pros</h1>
          <p className="text-lg text-[#3E4F48]">Joining is free. Handly takes a commission only when you get paid for a job.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {plans.map((p) => (
            <div key={p.name} className={cx("flex flex-col gap-4 rounded-3xl p-7", p.featured ? "border-2 border-accent bg-white shadow-lg" : "border border-line")}>
              <div className="flex items-center justify-between">
                <b className="text-xl">{p.name}</b>
                {p.featured && <span className="rounded-full bg-accent px-3 py-1 text-xs font-extrabold">Featured in search</span>}
              </div>
              <div>
                <b className="font-display text-4xl">{p.price}</b>
                <span className="block text-sm text-muted">{p.sub}</span>
              </div>
              <div className="rounded-xl bg-mist px-4 py-3">
                <b className="text-2xl">{Math.round(p.rate * 100)}%</b> commission per job
                <span className="block text-sm text-muted">
                  On a {gbp(example)} job you keep {gbp(example - example * p.rate)}
                </span>
              </div>
              <ul className="flex flex-col gap-2">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check size={18} className="flex-none text-brand" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/signup?role=pro" className={btn({ size: "lg", variant: p.featured ? "primary" : "outline", className: "mt-auto" })}>
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted">
          Customers pay a {gbp(s.serviceFee, { whole: false })} service fee per booking. Prices include VAT where applicable.
        </p>
      </div>
      <SiteFooter />
    </>
  );
}
