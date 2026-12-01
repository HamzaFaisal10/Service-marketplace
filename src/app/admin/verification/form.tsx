"use client";

import { useActionState, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { btn, cx, inputCls } from "@/components/ui";
import { verifyProviderAction } from "../actions";

export function VerifyForm({ providerId, payoutsConnected, hasInsurance, hasCert }: { providerId: string; payoutsConnected: boolean; hasInsurance: boolean; hasCert: boolean }) {
  const [state, action, pending] = useActionState(verifyProviderAction, undefined);
  const [decision, setDecision] = useState("approve");
  if (state?.ok) return <p className="rounded-xl bg-green-50 px-4 py-3 font-semibold text-green-800">{state.ok}</p>;
  const checks = [
    ["Name on ID matches the account holder", true],
    ["Insurance is in date", hasInsurance],
    ["Trade registration checked", hasCert],
    ["Payout account connected", payoutsConnected],
  ] as const;
  return (
    <ActionForm action={action} className="flex flex-col gap-3.5">
      <input type="hidden" name="providerId" value={providerId} />
      <fieldset className="grid gap-2.5 rounded-xl border border-line px-4 py-3.5 text-sm sm:grid-cols-2">
        <legend className="px-1.5 text-[13px] font-bold">Checks</legend>
        {checks.map(([l, d]) => (
          <label key={l} className="flex items-center gap-2">
            <input type="checkbox" defaultChecked={d} className="h-[18px] w-[18px] accent-brand" />
            {l}
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Note to the pro {decision === "reject" ? "(required)" : "(sent if rejected)"}
        <textarea name="note" rows={2} placeholder="e.g. Insurance certificate has expired. Please upload a current policy." className={cx(inputCls, "font-normal")} />
      </label>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
      <div className="flex justify-end gap-2.5">
        <button name="decision" value="reject" onClick={() => setDecision("reject")} disabled={pending} className={btn({ variant: "danger" })}>
          Reject
        </button>
        <button name="decision" value="approve" onClick={() => setDecision("approve")} disabled={pending} className={btn()}>
          {pending && decision === "approve" ? "Approving…" : "Approve and verify"}
        </button>
      </div>
    </ActionForm>
  );
}
