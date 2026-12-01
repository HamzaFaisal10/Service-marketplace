"use client";

import { useActionState } from "react";
import { ActionForm } from "@/components/action-form";
import { btn, inputCls } from "@/components/ui";
import { refundJobAction } from "../../actions";

export function RefundForm({ jobId, max }: { jobId: string; max: number }) {
  const [state, action, pending] = useActionState(refundJobAction, undefined);
  return (
    <ActionForm action={action} onSubmit={(e) => !confirm("Issue this refund to the customer's card?") && e.preventDefault()} className="flex flex-wrap items-end gap-2 rounded-xl bg-mist p-3">
      <input type="hidden" name="jobId" value={jobId} />
      <label className="flex flex-col gap-1 text-xs font-semibold">
        Refund £ (max {(max / 100).toFixed(2)})
        <input name="amount" inputMode="decimal" className={`${inputCls} w-28`} />
      </label>
      <label className="flex flex-1 flex-col gap-1 text-xs font-semibold">
        Reason
        <input name="reason" className={inputCls} />
      </label>
      <button disabled={pending} className={btn({ variant: "danger", size: "sm" })}>
        Refund
      </button>
      {state?.error && <span className="w-full text-sm font-semibold text-red-700">{state.error}</span>}
      {state?.ok && <span className="w-full text-sm font-semibold text-green-700">{state.ok}</span>}
    </ActionForm>
  );
}
