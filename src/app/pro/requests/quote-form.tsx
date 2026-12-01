"use client";

import { useActionState, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { Field, btn, cx, inputCls } from "@/components/ui";
import { sendQuoteAction } from "../actions";

export function QuoteForm({ jobId, rate, plan, initial }: { jobId: string; rate: number; plan: string; initial: number }) {
  const [amount, setAmount] = useState(String(initial));
  const [state, action, pending] = useActionState(sendQuoteAction, undefined);
  const v = Number(amount.replace(/[£,\s]/g, "")) || 0;
  const fee = v * rate;
  return (
    <ActionForm action={action} className="flex flex-col gap-3.5 rounded-2xl border-[1.5px] border-brand bg-brand-50 p-5">
      <input type="hidden" name="jobId" value={jobId} />
      <b className="text-[17px]">Send your quote</b>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Your price (£)">
          <input name="amount" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className={cx(inputCls, "text-lg font-bold")} />
        </Field>
        <Field label="Can start">
          <select name="availableFrom" className={inputCls}>
            {["Tomorrow", "Within 3 days", "This week", "Next week"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field label="Quote valid for">
          <select name="valid" defaultValue="3" className={inputCls}>
            <option value="2">2 days</option>
            <option value="3">3 days</option>
            <option value="7">7 days</option>
          </select>
        </Field>
      </div>
      <Field label="Message">
        <textarea name="message" rows={3} placeholder="What's included, parts, how long it takes" className={cx(inputCls, "resize-y leading-relaxed")} />
      </Field>
      <div className="flex justify-between rounded-xl bg-white px-3.5 py-3 text-sm">
        <span className="text-muted">
          Handly commission ({plan === "pro" ? "Pro" : "Basic"} plan, {Math.round(rate * 100)}%)
        </span>
        <span>− £{fee.toFixed(2)}</span>
      </div>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-semibold text-green-700">{state.ok}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>
          You receive <b className="font-display text-[22px]">£{(v - fee).toFixed(2)}</b>
        </span>
        <button disabled={pending} className={btn()}>
          {pending ? "Sending…" : "Send quote"}
        </button>
      </div>
    </ActionForm>
  );
}
