"use client";

import { ActionForm } from "@/components/action-form";
import { useActionState } from "react";
import { Field, btn, cx, inputCls } from "@/components/ui";
import { PhotoUploader } from "@/components/uploader";
import { disputeAction } from "@/app/(customer)/actions";

export function DisputeForm({ jobId }: { jobId: string }) {
  const [state, action, pending] = useActionState(disputeAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      <input type="hidden" name="jobId" value={jobId} />
      <Field label="What went wrong?">
        <select name="reason" className={inputCls}>
          {["Work not finished", "Poor quality work", "Damage to property", "Pro didn't turn up", "Charged more than agreed", "Other"].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </Field>
      <Field label="Tell us what happened">
        <textarea name="details" rows={5} required minLength={20} className={cx(inputCls, "resize-y leading-relaxed")} />
      </Field>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Photos of the problem (recommended)</span>
        <PhotoUploader name="evidence" folder="disputes" max={6} />
      </div>
      {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{state.error}</p>}
      <button disabled={pending} className={btn({ variant: "dark", size: "lg", className: "self-start" })}>
        {pending ? "Sending…" : "Open dispute"}
      </button>
    </ActionForm>
  );
}
