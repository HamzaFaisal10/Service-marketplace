"use client";

import { useActionState, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { btn, cx, inputCls } from "@/components/ui";
import { resolveDisputeAction } from "../actions";

const gbp = (p: number) => `£${(p / 100).toFixed(2)}`;

export function ResolveForm({ disputeId, total, amount, rate, pro, customer }: { disputeId: string; total: number; amount: number; rate: number; pro: string; customer: string }) {
  const [state, action, pending] = useActionState(resolveDisputeAction, undefined);
  const [pick, setPick] = useState<"refund" | "partial" | "release">("partial");
  const [partial, setPartial] = useState((Math.round(amount / 3 / 100)).toString());
  const p = Math.min(total, Math.round(Number(partial) * 100) || 0);
  const proGets = (work: number) => gbp(work - Math.round(work * rate));
  const opts = [
    ["refund", "Full refund to customer", `${gbp(total)} back to ${customer} · ${pro} gets nothing`],
    ["partial", "Partial refund", `${gbp(p)} to ${customer} · ${proGets(Math.max(0, amount - p))} to ${pro} after commission`],
    ["release", "Release payment to pro", `${proGets(amount)} to ${pro} after ${Math.round(rate * 100)}% commission`],
  ] as const;
  if (state?.ok) return <p className="rounded-xl bg-green-50 px-4 py-3 font-semibold text-green-800">{state.ok}</p>;
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      <input type="hidden" name="disputeId" value={disputeId} />
      <input type="hidden" name="resolution" value={pick} />
      <b className="text-[15px]">Resolution</b>
      {opts.map(([k, t, s]) => (
        <button type="button" key={k} role="radio" aria-checked={pick === k} onClick={() => setPick(k)} className={cx("flex items-center gap-3 rounded-xl p-3.5 text-left", pick === k ? "border-2 border-brand" : "border border-line-2")}>
          <span className={cx("h-[18px] w-[18px] flex-none rounded-full", pick === k ? "border-[5px] border-brand" : "border-2 border-[#8AA39A]")} />
          <span className="flex flex-1 flex-col gap-0.5">
            <b>{t}</b>
            <span className="text-[13px] text-muted">{s}</span>
          </span>
        </button>
      ))}
      {pick === "partial" && (
        <label className="flex items-center gap-2 text-sm font-semibold">
          Refund amount £
          <input name="refundAmount" value={partial} onChange={(e) => setPartial(e.target.value)} inputMode="decimal" className={cx(inputCls, "w-32")} />
        </label>
      )}
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Note to both sides
        <textarea name="note" rows={2} placeholder="e.g. Hedge work wasn't completed as quoted, so we've refunded a third of the job." className={cx(inputCls, "font-normal")} />
      </label>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
      <button disabled={pending} className={btn({ variant: "dark", className: "self-end" })}>
        {pending ? "Resolving…" : "Resolve dispute"}
      </button>
    </ActionForm>
  );
}
