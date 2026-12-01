"use client";

import { useActionState, useState } from "react";
import { Trash2 } from "lucide-react";
import type { FieldDef } from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { Field, btn, inputCls } from "@/components/ui";
import { saveCategoryAction } from "../actions";

type Cat = { id: string; name: string; description: string; priceHint: string; active: boolean; fields: FieldDef[] };

export function CategoryForm({ cat }: { cat: Cat | null }) {
  const [state, action, pending] = useActionState(saveCategoryAction, undefined);
  const [fields, setFields] = useState<(FieldDef & { opts?: string })[]>((cat?.fields ?? []).map((f) => ({ ...f, opts: f.options?.join(", ") })));
  const set = (i: number, patch: Partial<FieldDef & { opts?: string }>) => setFields(fields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const out = fields.map(({ opts, ...f }) => ({ ...f, options: f.type === "select" ? (opts ?? "").split(",").map((s) => s.trim()).filter(Boolean) : undefined }));
  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      {cat && <input type="hidden" name="id" value={cat.id} />}
      <input type="hidden" name="fields" value={JSON.stringify(out)} />
      <h2 className="text-xl font-bold">{cat ? `Edit ${cat.name}` : "New category"}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name"><input name="name" defaultValue={cat?.name} className={inputCls} /></Field>
        <Field label="Price hint"><input name="priceHint" defaultValue={cat?.priceHint} placeholder="From £35/hr" className={inputCls} /></Field>
      </div>
      <Field label="Description"><input name="description" defaultValue={cat?.description} className={inputCls} /></Field>
      <label className="flex items-center gap-2.5 text-sm font-semibold">
        <input type="checkbox" name="active" defaultChecked={cat?.active ?? true} className="h-[18px] w-[18px] accent-brand" /> Show this category to customers
      </label>
      <div className="flex flex-col gap-2">
        <b className="text-sm">Questions on the post-a-job form</b>
        {fields.map((f, i) => (
          <div key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1.4fr_0.8fr_1.6fr_auto_auto] sm:items-center">
            <input aria-label="Question" value={f.label} onChange={(e) => set(i, { label: e.target.value })} className={inputCls} />
            <select aria-label="Answer type" value={f.type} onChange={(e) => set(i, { type: e.target.value as FieldDef["type"] })} className={inputCls}>
              <option value="select">Dropdown</option>
              <option value="text">Text</option>
              <option value="number">Number</option>
            </select>
            <input aria-label="Options, comma separated" disabled={f.type !== "select"} placeholder={f.type === "select" ? "Option A, Option B" : "—"} value={f.type === "select" ? f.opts ?? "" : ""} onChange={(e) => set(i, { opts: e.target.value })} className={inputCls} />
            <label className="flex items-center gap-1.5 text-xs font-semibold">
              <input type="checkbox" checked={!!f.required} onChange={(e) => set(i, { required: e.target.checked })} className="h-4 w-4 accent-brand" /> Required
            </label>
            <button type="button" aria-label="Remove question" onClick={() => setFields(fields.filter((_, j) => j !== i))} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-mist"><Trash2 size={16} /></button>
          </div>
        ))}
        <button type="button" onClick={() => setFields([...fields, { key: "", label: "", type: "select", opts: "" }])} className="self-start text-sm font-bold text-brand">+ Add question</button>
      </div>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red-700">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-semibold text-green-700">{state.ok}</p>}
      <button disabled={pending} className={btn({ className: "self-start" })}>{cat ? "Save category" : "Create category"}</button>
    </ActionForm>
  );
}
