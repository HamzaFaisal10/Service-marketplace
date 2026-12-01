"use client";

import { useActionState } from "react";
import { ActionForm } from "@/components/action-form";
import { btn, cx, inputCls } from "@/components/ui";
import { jobStepAction } from "../../actions";

export function StepButton({ jobId, step, label, confirm: ask }: { jobId: string; step: string; label: string; confirm?: string }) {
  const [state, action, pending] = useActionState(jobStepAction, undefined);
  return (
    <ActionForm action={action} onSubmit={(e) => ask && !confirm(ask) && e.preventDefault()} className="flex flex-col items-end gap-1">
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="step" value={step} />
      <button disabled={pending} className={btn()}>
        {pending ? "Saving…" : label}
      </button>
      {state?.error && <span className="text-sm font-semibold text-red-700">{state.error}</span>}
    </ActionForm>
  );
}

export function DisputeResponse({ jobId, reason, details, existing }: { jobId: string; reason: string; details: string; existing: string | null }) {
  const [state, action, pending] = useActionState(jobStepAction, undefined);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-red-50 p-5">
      <b className="text-red-800">Dispute: {reason}</b>
      <p className="text-sm text-[#33443D]">&ldquo;{details}&rdquo;</p>
      {existing ? (
        <p className="text-sm">
          <b>Your response:</b> {existing}
        </p>
      ) : (
        <ActionForm action={action} className="flex flex-col gap-2">
          <input type="hidden" name="jobId" value={jobId} />
          <input type="hidden" name="step" value="dispute" />
          <label className="text-sm font-semibold" htmlFor="dispute-response">
            Your side of the story
          </label>
          <textarea id="dispute-response" name="response" rows={3} className={cx(inputCls, "resize-y")} />
          {state?.error && <span className="text-sm font-semibold text-red-700">{state.error}</span>}
          <button disabled={pending} className={btn({ variant: "dark", className: "self-start" })}>
            Send to Handly
          </button>
        </ActionForm>
      )}
      <span className="text-xs text-muted">Payment stays on hold until Handly resolves the dispute.</span>
    </div>
  );
}
