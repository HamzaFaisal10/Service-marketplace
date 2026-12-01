import type { Metadata } from "next";
import { Check } from "lucide-react";
import { requireProvider } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageTitle, btn, cx } from "@/components/ui";
import { fmtDate, gbp } from "@/lib/format";
import { changePlanAction } from "../actions";

export const metadata: Metadata = { title: "Plan & billing" };

export default async function Plan() {
  const { provider } = await requireProvider();
  const s = await getSettings();
  const plans = [
    { key: "basic", name: "Basic", price: "Free", rate: s.commission.basic, perks: ["Profile and Verified badge", "Unlimited quotes", "Weekly payouts"] },
    { key: "pro", name: "Pro", price: `${gbp(s.proPlanPrice)}/month`, rate: s.commission.pro, perks: ["Lower commission on every job", "Featured tag and higher placement in search", "Priority support"] },
  ];
  return (
    <div className="flex max-w-[900px] flex-col gap-5">
      <PageTitle title="Plan & billing" />
      {provider.plan === "pro" && provider.planRenewsAt && <p className="text-sm text-muted">Your Pro plan renews on {fmtDate(provider.planRenewsAt, "long")}. Cancel any time; you keep Pro until then.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((p) => {
          const current = provider.plan === p.key;
          return (
            <div key={p.key} className={cx("flex flex-col gap-4 rounded-3xl bg-white p-6", current ? "border-2 border-brand" : "border border-line")}>
              <div className="flex items-center justify-between">
                <b className="text-xl">{p.name}</b>
                {current && <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand">Current plan</span>}
              </div>
              <b className="font-display text-3xl">{p.price}</b>
              <span className="rounded-xl bg-mist px-3.5 py-2.5"><b>{Math.round(p.rate * 100)}%</b> commission per job</span>
              <ul className="flex flex-col gap-2 text-sm">
                {p.perks.map((x) => (
                  <li key={x} className="flex gap-2"><Check size={17} className="text-brand" aria-hidden="true" />{x}</li>
                ))}
              </ul>
              {!current && (
                <form action={changePlanAction} className="mt-auto">
                  <input type="hidden" name="plan" value={p.key} />
                  <button className={btn({ variant: p.key === "pro" ? "primary" : "ghost", className: "w-full" })}>{p.key === "pro" ? "Upgrade to Pro" : "Switch to Basic"}</button>
                </form>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-sm text-muted">Commission is taken from each payout automatically. Your plan is billed to the card on your payout account.</p>
    </div>
  );
}
