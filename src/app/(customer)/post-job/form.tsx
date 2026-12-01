"use client";

import { ActionForm } from "@/components/action-form";
import { useActionState, useState } from "react";
import type { FieldDef } from "@/db/schema";
import { Field, btn, cx, inputCls } from "@/components/ui";
import { PhotoUploader } from "@/components/uploader";
import { postJobAction } from "../actions";

const BUDGETS = [
  ["", "Not sure yet"],
  ["50-100", "£50 – £100"],
  ["100-250", "£100 – £250"],
  ["250-500", "£250 – £500"],
  ["500-1000", "£500 – £1,000"],
  ["1000-3000", "£1,000+"],
];

export function PostJobForm({ cats, initial, pro, postcode }: { cats: { id: string; slug: string; name: string; fields: FieldDef[] }[]; initial: string; pro?: string; postcode: string }) {
  const [catId, setCatId] = useState(initial);
  const [state, action, pending] = useActionState(postJobAction, undefined);
  const cat = cats.find((c) => c.id === catId)!;
  return (
    <div className="flex flex-wrap items-start gap-6">
      <ActionForm action={action} className="flex min-w-0 flex-[999_1_560px] flex-col gap-6 rounded-[18px] bg-white p-6 sm:p-7">
        <input type="hidden" name="categoryId" value={catId} />
        {pro && <input type="hidden" name="pro" value={pro} />}
        <fieldset className="flex flex-col gap-2.5">
          <legend className="mb-2.5 text-[15px] font-bold">What do you need?</legend>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setCatId(c.id)}
                aria-pressed={c.id === catId}
                className={cx("rounded-[10px] px-4 py-2.5", c.id === catId ? "border-2 border-brand bg-brand-100 font-bold text-brand" : "border border-line-2 font-semibold hover:bg-mist")}
              >
                {c.name}
              </button>
            ))}
          </div>
        </fieldset>
        <div key={cat.id} className="flex flex-col gap-3.5 rounded-2xl border border-dashed border-brand-200 bg-brand-50 p-[18px]">
          <span className="text-xs font-bold uppercase tracking-wider text-brand">{cat.name} details</span>
          <div className="grid gap-3 sm:grid-cols-2">
            {cat.fields.map((f) => (
              <Field key={f.key} label={`${f.label}${f.required ? "" : " (optional)"}`}>
                {f.type === "select" ? (
                  <select name={`f_${f.key}`} required={f.required} defaultValue="" className={inputCls}>
                    <option value="" disabled>
                      Choose…
                    </option>
                    {f.options!.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <input name={`f_${f.key}`} type={f.type === "number" ? "number" : "text"} min={f.type === "number" ? 1 : undefined} required={f.required} className={inputCls} />
                )}
              </Field>
            ))}
          </div>
        </div>
        <Field label="Job title (optional)" hint="We'll write one for you if you leave this blank">
          <input name="title" maxLength={90} placeholder={`e.g. ${cat.slug === "plumbing" ? "Boiler not heating" : cat.slug === "painting" ? "Paint hallway and stairs" : `${cat.name} needed`}`} className={inputCls} />
        </Field>
        <Field label="Describe the job">
          <textarea name="description" rows={4} required minLength={15} placeholder="What needs doing, how big it is, anything a pro should know before quoting" className={cx(inputCls, "resize-y leading-relaxed")} />
        </Field>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Photos (optional)</span>
          <PhotoUploader name="photos" folder="jobs" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Budget">
            <select name="budget" className={inputCls}>
              {BUDGETS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="When?">
            <select name="preferredDate" className={inputCls}>
              {["Within 3 days", "This week", "Next week", "Next two weeks", "Flexible"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Postcode">
            <input name="postcode" defaultValue={postcode} required className={cx(inputCls, "uppercase")} />
          </Field>
        </div>
        <Field label="Address (only shared with the pro you choose)">
          <input name="address" placeholder="House number and street" className={inputCls} />
        </Field>
        {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{state.error}</p>}
        <button disabled={pending} className={btn({ size: "lg", className: "self-start" })}>
          {pending ? "Posting…" : "Post job and get quotes"}
        </button>
      </ActionForm>
      <aside className="flex min-w-[280px] flex-[1_1_300px] flex-col gap-[18px] rounded-[18px] bg-ink p-6 text-white">
        <h2 className="font-display text-[22px] font-bold">What happens next</h2>
        {[
          "Verified pros whose service area covers your postcode are told straight away.",
          "Quotes usually arrive within a few hours. We let you know in the app.",
          "Compare price, rating and reply time, then accept one. No obligation.",
        ].map((t, i) => (
          <div key={i} className="flex gap-3">
            <span className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full bg-accent font-extrabold text-ink">{i + 1}</span>
            <span className="text-[15px] leading-snug text-[#D4E3DC]">{t}</span>
          </div>
        ))}
      </aside>
    </div>
  );
}
