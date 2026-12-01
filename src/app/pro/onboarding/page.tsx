import Link from "next/link";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { getCategories } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { cx } from "@/components/ui";
import { OnboardingStep } from "./steps";

export const metadata: Metadata = { title: "Get verified" };

const STEPS = [
  ["Business details", "Name, phone, bio"],
  ["Services", "Categories and prices"],
  ["Service area", "Postcode, radius, hours"],
  ["Documents", "ID and insurance"],
  ["Payouts and plan", "Bank and commission"],
];

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const sp = await searchParams;
  const { user, provider } = await requireProvider();
  const maxStep = Math.min(5, provider.onboardingStep);
  const step = Math.min(maxStep, Math.max(1, Number(sp.step) || maxStep));
  const [cats, myCats, svcs, hours, docs, s] = await Promise.all([
    getCategories(),
    db.select().from(schema.providerCategories).where(eq(schema.providerCategories.providerId, user.id)),
    db.select().from(schema.services).where(eq(schema.services.providerId, user.id)),
    db.select().from(schema.availability).where(eq(schema.availability.providerId, user.id)),
    db.select().from(schema.verificationDocs).where(eq(schema.verificationDocs.providerId, user.id)),
    getSettings(),
  ]);
  const status = provider.verificationStatus;
  if (status === "approved")
    return (
      <div className="flex max-w-[640px] flex-col gap-4 rounded-3xl bg-white p-8">
        <h1 className="font-display text-3xl font-bold">You&apos;re verified</h1>
        <p className="text-muted">Your Verified badge is live and you appear in search. Keep your profile up to date from these pages:</p>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/pro/services" className="rounded-xl bg-brand px-5 py-3 font-bold text-white">Services and prices</Link>
          <Link href="/pro/availability" className="rounded-xl border border-line-2 px-5 py-3 font-semibold">Hours and days off</Link>
          <Link href="/pro/settings" className="rounded-xl border border-line-2 px-5 py-3 font-semibold">Profile and photos</Link>
        </div>
      </div>
    );
  return (
    <div className="flex flex-col gap-6">
      {status === "pending" && <p className="rounded-2xl bg-amber-50 px-5 py-4 font-semibold text-amber-800">Your details are with our team. You can still edit them below.</p>}
      {status === "rejected" && provider.rejectionNote && (
        <p className="rounded-2xl bg-red-50 px-5 py-4 text-red-800">
          <b>What to fix:</b> {provider.rejectionNote} Update the step below and submit again.
        </p>
      )}
      <div className="flex flex-wrap items-start gap-7">
        <nav aria-label="Onboarding steps" className="flex max-w-[280px] flex-[1_1_240px] flex-col gap-1.5">
          {STEPS.map(([t, sub], i) => {
            const n = i + 1;
            const done = n < provider.onboardingStep;
            const cur = n === step;
            const reachable = n <= maxStep;
            const inner = (
              <>
                <span className={cx("flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full text-sm font-extrabold", done && !cur ? "bg-done text-white" : cur ? "bg-brand text-white" : "bg-line-2 text-[#33443D]")}>{done && !cur ? "✓" : n}</span>
                <span className="flex flex-col">
                  <b className="text-[15px]">{t}</b>
                  <span className="text-xs text-muted">{sub}</span>
                </span>
              </>
            );
            return reachable ? (
              <Link key={t} href={`/pro/onboarding?step=${n}`} aria-current={cur ? "step" : undefined} className={cx("flex items-center gap-3 rounded-xl px-3.5 py-3 text-ink", cur && "bg-white")}>
                {inner}
              </Link>
            ) : (
              <span key={t} className="flex items-center gap-3 rounded-xl px-3.5 py-3 opacity-60">
                {inner}
              </span>
            );
          })}
          <div className="mt-3 rounded-xl bg-white p-3.5 text-[13px] leading-relaxed text-[#33443D]">Most pros finish in about 10 minutes. Our team checks documents within 1 working day.</div>
        </nav>
        <section className="flex min-w-0 flex-[999_1_520px] flex-col gap-[22px] rounded-[20px] bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-bold text-brand">Step {step} of 5</span>
            <h1 className="font-display text-[30px] font-bold">{STEPS[step - 1]![0]}</h1>
            <span className="mt-1.5 h-1.5 rounded-full bg-line">
              <span className="block h-1.5 rounded-full bg-brand" style={{ width: `${step * 20}%` }} />
            </span>
          </div>
          <OnboardingStep
            step={step}
            data={{
              businessName: provider.businessName, bio: provider.bio, businessType: provider.businessType, years: provider.yearsTrading, phone: user.phone ?? "",
              cats: cats.map((c) => ({ id: c.id, name: c.name })), myCats: myCats.map((c) => c.categoryId),
              services: svcs.map((x) => ({ title: x.title, categoryId: x.categoryId, unit: x.unit, price: x.priceFrom ? String(x.priceFrom / 100) : "" })),
              postcode: provider.basePostcode ?? user.postcode ?? "", radius: provider.serviceRadiusKm, hours,
              docs: docs.map((d) => ({ type: d.type, url: d.url, name: d.fileName, sizeKb: d.sizeKb, status: d.status })),
              bank: provider.payoutBank, plan: provider.plan, commission: s.commission, proPrice: s.proPlanPrice,
            }}
          />
        </section>
      </div>
    </div>
  );
}
