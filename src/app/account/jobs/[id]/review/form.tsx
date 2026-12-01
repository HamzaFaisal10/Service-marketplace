"use client";

import { ActionForm } from "@/components/action-form";
import { useActionState, useState } from "react";
import { btn, cx, inputCls } from "@/components/ui";
import { PhotoUploader } from "@/components/uploader";
import { reviewAction } from "@/app/(customer)/actions";

const ASPECTS = [
  ["rating", "Overall", "Your overall rating"],
  ["quality", "Quality", "Was the work done well?"],
  ["punctuality", "Punctuality", "Did they arrive and finish on time?"],
  ["value", "Value", "Was the price fair?"],
] as const;

export function ReviewForm({ jobId, title }: { jobId: string; title: string }) {
  const [vals, setVals] = useState<Record<string, number>>({ rating: 5, quality: 5, punctuality: 5, value: 5 });
  const [state, action, pending] = useActionState(reviewAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-6">
      <input type="hidden" name="jobId" value={jobId} />
      {ASPECTS.map(([k, label, hint]) => (
        <fieldset key={k} className="flex flex-wrap items-center justify-between gap-4 border-b border-mist pb-4">
          <input type="hidden" name={k} value={vals[k]} />
          <legend className="sr-only">{label}</legend>
          <span className="flex flex-col gap-0.5">
            <b className="text-base">{label}</b>
            <span className="text-[13px] text-muted">{hint}</span>
          </span>
          <span className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                aria-label={`${label} ${n} star${n === 1 ? "" : "s"}`}
                aria-pressed={vals[k]! >= n}
                onClick={() => setVals({ ...vals, [k]: n })}
                className={cx("h-11 w-11 text-[30px] leading-none", n <= vals[k]! ? "text-[#F2B51D]" : "text-line-2")}
              >
                ★
              </button>
            ))}
            <b className="w-7 text-right">{vals[k]}</b>
          </span>
        </fieldset>
      ))}
      <label className="flex flex-col gap-2 text-[15px] font-bold">
        Tell others about the job
        <textarea name="text" rows={4} required minLength={10} placeholder={`What was ${title.toLowerCase()} like? Would you book them again?`} className={cx(inputCls, "resize-y leading-relaxed")} />
      </label>
      <div className="flex flex-col gap-2">
        <b className="text-[15px]">Add photos (optional)</b>
        <PhotoUploader name="photos" folder="reviews" max={4} />
      </div>
      {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className={btn({ size: "lg" })}>
          {pending ? "Posting…" : "Post review"}
        </button>
        <span className="text-[13px] text-muted">Your first name and area show with the review. The pro can reply once.</span>
      </div>
    </ActionForm>
  );
}
