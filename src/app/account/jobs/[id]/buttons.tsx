"use client";

import { useActionState } from "react";
import { btn } from "@/components/ui";
import { cancelAction, completeAction } from "@/app/(customer)/actions";

export function CompleteButton({ jobId, deposit }: { jobId: string; deposit: boolean }) {
  const [state, action, pending] = useActionState(completeAction, undefined);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(deposit ? "Mark complete? The remaining balance will be charged to your card and payment released to the pro." : "Mark the job complete and release payment to the pro?")) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="jobId" value={jobId} />
      <button disabled={pending} className={btn()}>
        {pending ? "Releasing payment…" : "Mark job complete"}
      </button>
      {state?.error && <span className="text-sm font-semibold text-red-700">{state.error}</span>}
    </form>
  );
}

export function CancelButton({ jobId, paid }: { jobId: string; paid: boolean }) {
  const [state, action, pending] = useActionState(cancelAction, undefined);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm(paid ? "Cancel this booking? You'll get a full refund." : "Cancel this job?")) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="jobId" value={jobId} />
      <button disabled={pending} className={btn({ variant: "ghost" })}>
        {pending ? "Cancelling…" : paid ? "Cancel and refund" : "Cancel job"}
      </button>
      {state?.error && <span className="max-w-xs text-right text-sm font-semibold text-red-700">{state.error}</span>}
    </form>
  );
}
