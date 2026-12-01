"use client";

import { ActionForm } from "@/components/action-form";
import { useActionState, useState } from "react";
import { CreditCard, Lock, ShieldCheck } from "lucide-react";
import { Avatar, Field, btn, cx, inputCls } from "@/components/ui";
import { payAction } from "../../actions";

const gbp = (p: number) => `£${(p / 100).toFixed(2)}`;

function formatCard(v: string) {
  return v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
}
function formatExpiry(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
}

export function CheckoutForm(p: {
  jobId: string; number: number; title: string; when: string; proName: string; proHue: number; lines: { label: string; amount: number }[];
  serviceFee: number; total: number; deposit: number; depositPct: number; credit: number; savedLast4: string | null; postcode: string; autoRelease: number;
}) {
  const [mode, setMode] = useState<"full" | "deposit">("full");
  const [card, setCard] = useState("");
  const [exp, setExp] = useState("");
  const [state, action, pending] = useActionState(payAction, undefined);
  const due = mode === "full" ? p.total : p.deposit;
  const toPay = Math.max(0, due - p.credit);
  const opt = (m: "full" | "deposit", title: string, sub: string) => (
    <button type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={cx("flex items-start gap-3.5 rounded-2xl p-4 text-left", mode === m ? "border-2 border-brand bg-brand-50" : "border border-line-2 bg-white")}>
      <span className={cx("mt-0.5 h-5 w-5 flex-none rounded-full", mode === m ? "border-[6px] border-brand" : "border-2 border-[#8AA39A]")} />
      <span className="flex flex-col gap-0.5">
        <b className="text-base">{title}</b>
        <span className="text-sm text-muted">{sub}</span>
      </span>
    </button>
  );
  return (
    <ActionForm action={action} className="flex flex-wrap items-start gap-6">
      <input type="hidden" name="jobId" value={p.jobId} />
      <input type="hidden" name="mode" value={mode} />
      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
        <section className="flex flex-col gap-3 rounded-[18px] bg-white p-6" role="radiogroup" aria-label="Payment option">
          <h2 className="text-lg font-bold">How do you want to pay?</h2>
          {opt("full", "Pay in full", `${gbp(p.total)} now, held by Handly until the job is done`)}
          {opt("deposit", `Pay a ${p.depositPct}% deposit`, `${gbp(p.deposit)} now, ${gbp(p.total - p.deposit)} charged to the same card when you confirm the job is complete`)}
        </section>
        <section className="flex flex-col gap-3.5 rounded-[18px] bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Card details</h2>
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <Lock size={13} aria-hidden="true" /> Encrypted payment
            </span>
          </div>
          <Field label="Card number">
            <span className={cx("flex items-center gap-2.5 rounded-[10px] border bg-white px-3.5", state?.field === "card" ? "border-red-500" : "border-line-2 focus-within:border-brand")}>
              <CreditCard size={18} className="text-muted" aria-hidden="true" />
              <input name="card" value={card} onChange={(e) => setCard(formatCard(e.target.value))} inputMode="numeric" autoComplete="cc-number" placeholder="1234 1234 1234 1234" required className="flex-1 bg-transparent py-3 font-mono tracking-wider outline-none" />
            </span>
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Expiry">
              <input name="expiry" value={exp} onChange={(e) => setExp(formatExpiry(e.target.value))} inputMode="numeric" autoComplete="cc-exp" placeholder="MM / YY" required className={cx(inputCls, state?.field === "expiry" && "border-red-500")} />
            </Field>
            <Field label="CVC">
              <input name="cvc" inputMode="numeric" autoComplete="cc-csc" maxLength={4} placeholder="123" required className={cx(inputCls, state?.field === "cvc" && "border-red-500")} />
            </Field>
            <Field label="Postcode">
              <input name="postcode" defaultValue={p.postcode} autoComplete="postal-code" className={cx(inputCls, "uppercase")} />
            </Field>
          </div>
          <label className="flex items-center gap-2.5 text-sm text-[#33443D]">
            <input type="checkbox" name="save" defaultChecked className="h-[18px] w-[18px] accent-brand" />
            Save this card for next time
          </label>
          <p className="rounded-xl bg-mist px-3.5 py-2.5 text-[13px] text-muted">
            Use card <b className="font-mono text-ink">4242 4242 4242 4242</b>, any future expiry date and any 3-digit CVC.
            {p.savedLast4 ? ` Your saved card ends ${p.savedLast4}.` : ""}
          </p>
          {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700">{state.error}</p>}
        </section>
      </div>
      <aside className="flex min-w-[280px] flex-[1_1_320px] flex-col gap-3.5 rounded-[18px] bg-white p-6 lg:sticky lg:top-24">
        <span className="text-[13px] text-muted">Job #{`HJ-${20000 + p.number}`}</span>
        <b className="text-[17px]">{p.title}</b>
        <div className="flex items-center gap-2.5 text-sm">
          <Avatar name={p.proName} hue={p.proHue} size={36} square />
          <span>
            {p.proName}
            {p.when ? ` · ${p.when}` : ""}
          </span>
        </div>
        <div className="flex flex-col gap-2.5 border-y border-line py-3.5 text-[15px]">
          {p.lines.map((l) => (
            <span key={l.label} className="flex justify-between gap-3">
              <span>{l.label}</span>
              <b>{gbp(l.amount)}</b>
            </span>
          ))}
          <span className="flex justify-between text-muted">
            <span>Service fee</span>
            <span>{gbp(p.serviceFee)}</span>
          </span>
          <span className="flex justify-between font-bold">
            <span>Total</span>
            <span>{gbp(p.total)}</span>
          </span>
          {p.credit > 0 && (
            <span className="flex justify-between font-semibold text-green-700">
              <span>Handly credit</span>
              <span>− {gbp(Math.min(p.credit, due))}</span>
            </span>
          )}
        </div>
        <span className="flex items-baseline justify-between">
          <b>Due today</b>
          <b className="font-display text-[28px]">{gbp(toPay)}</b>
        </span>
        <button disabled={pending} className={btn({ size: "lg" })}>
          {pending ? "Processing payment…" : `Pay ${gbp(toPay)}`}
        </button>
        <span className="flex gap-2 text-[13px] leading-snug text-muted">
          <ShieldCheck size={16} className="flex-none text-brand" aria-hidden="true" />
          Handly releases the money to the pro when you mark the job complete, or {p.autoRelease} hours after they finish if you do nothing.
        </span>
      </aside>
    </ActionForm>
  );
}
