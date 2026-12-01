"use client";

import { useActionState, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { Field, btn, inputCls } from "@/components/ui";
import { saveSettingsAction } from "../actions";

export function SettingsForm(p: { basic: number; pro: number; serviceFee: number; deposit: number; autoRelease: number; proPrice: number }) {
  const [state, action, pending] = useActionState(saveSettingsAction, undefined);
  const [basic, setBasic] = useState(String(p.basic));
  const [pro, setPro] = useState(String(p.pro));
  const ex = 200;
  return (
    <ActionForm action={action} className="flex flex-col gap-5 rounded-2xl bg-white p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Basic plan commission (%)" hint={`Pro keeps £${(ex - (ex * Number(basic)) / 100).toFixed(2)} of a £${ex} job`}>
          <input name="basic" value={basic} onChange={(e) => setBasic(e.target.value)} inputMode="decimal" className={inputCls} />
        </Field>
        <Field label="Pro plan commission (%)" hint={`Pro keeps £${(ex - (ex * Number(pro)) / 100).toFixed(2)} of a £${ex} job`}>
          <input name="pro" value={pro} onChange={(e) => setPro(e.target.value)} inputMode="decimal" className={inputCls} />
        </Field>
        <Field label="Pro plan price (£ per month)">
          <input name="proPrice" defaultValue={p.proPrice} inputMode="decimal" className={inputCls} />
        </Field>
        <Field label="Customer service fee (£ per booking)">
          <input name="serviceFee" defaultValue={p.serviceFee} inputMode="decimal" className={inputCls} />
        </Field>
        <Field label="Deposit option (%)">
          <input name="deposit" defaultValue={p.deposit} inputMode="decimal" className={inputCls} />
        </Field>
        <Field label="Auto-release payment after (hours)" hint="If the customer doesn't confirm or dispute">
          <input name="autoRelease" defaultValue={p.autoRelease} inputMode="numeric" className={inputCls} />
        </Field>
      </div>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-semibold text-green-700">{state.ok}</p>}
      <button disabled={pending} className={btn({ className: "self-start" })}>Save settings</button>
    </ActionForm>
  );
}
