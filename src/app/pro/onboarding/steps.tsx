"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { Check, FileText, Landmark, Loader2, Trash2, Upload } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { Field, btn, cx, inputCls } from "@/components/ui";
import { uploadFile } from "@/components/uploader";
import { HoursFields } from "../forms";
import { saveOnboardingAction } from "../actions";

type Data = {
  businessName: string; bio: string; businessType: string; years: number; phone: string;
  cats: { id: string; name: string }[]; myCats: string[]; services: { title: string; categoryId: string; unit: string; price: string }[];
  postcode: string; radius: number; hours: { weekday: number; startMin: number; endMin: number }[];
  docs: { type: string; url: string; name: string; sizeKb: number; status: string }[];
  bank: string | null; plan: string; commission: { basic: number; pro: number }; proPrice: number;
};

const BANKS = ["Barclays", "HSBC", "Lloyds", "NatWest", "Santander", "Nationwide", "Monzo", "Starling", "Halifax", "Metro Bank"];

export function OnboardingStep({ step, data }: { step: number; data: Data }) {
  const [state, action, pending] = useActionState(saveOnboardingAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-5">
      <input type="hidden" name="step" value={step} />
      {step === 1 && <Business d={data} />}
      {step === 2 && <Services d={data} />}
      {step === 3 && <Area d={data} />}
      {step === 4 && <Docs d={data} />}
      {step === 5 && <Payouts d={data} />}
      {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{state.error}</p>}
      <div className="flex items-center justify-between border-t border-line pt-4">
        {step > 1 ? (
          <Link href={`/pro/onboarding?step=${step - 1}`} className={btn({ variant: "ghost" })}>
            Back
          </Link>
        ) : (
          <span />
        )}
        <button disabled={pending} className={btn()}>
          {pending ? "Saving…" : step === 5 ? "Submit for review" : "Save and continue"}
        </button>
      </div>
    </ActionForm>
  );
}

function Business({ d }: { d: Data }) {
  return (
    <>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Business name">
          <input name="businessName" defaultValue={d.businessName} required className={inputCls} />
        </Field>
        <Field label="Phone">
          <input name="phone" defaultValue={d.phone} autoComplete="tel" className={inputCls} />
        </Field>
        <Field label="Business type">
          <select name="businessType" defaultValue={d.businessType} className={inputCls}>
            <option>Sole trader</option>
            <option>Limited company</option>
            <option>Partnership</option>
          </select>
        </Field>
        <Field label="Years trading">
          <input name="yearsTrading" type="number" min={0} defaultValue={d.years} className={inputCls} />
        </Field>
      </div>
      <Field label="Short bio" hint="What you do, where you work and why customers pick you. Shown on your profile.">
        <textarea name="bio" rows={4} defaultValue={d.bio} className={cx(inputCls, "resize-y leading-relaxed")} />
      </Field>
    </>
  );
}

function Services({ d }: { d: Data }) {
  const [cats, setCats] = useState<string[]>(d.myCats);
  const [rows, setRows] = useState(d.services.length ? d.services : [{ title: "", categoryId: d.myCats[0] ?? "", unit: "fixed", price: "" }]);
  const set = (i: number, k: string, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <>
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-sm font-semibold">Categories you work in</legend>
        <div className="flex flex-wrap gap-2">
          {d.cats.map((c) => {
            const on = cats.includes(c.id);
            return (
              <label key={c.id} className={cx("cursor-pointer rounded-[10px] px-3.5 py-2.5", on ? "border-2 border-brand bg-brand-100 font-bold text-brand" : "border border-line-2")}>
                <input type="checkbox" name="categories" value={c.id} checked={on} onChange={() => setCats(on ? cats.filter((x) => x !== c.id) : [...cats, c.id])} className="sr-only" />
                {on ? "✓ " : ""}
                {c.name}
              </label>
            );
          })}
        </div>
      </fieldset>
      <input type="hidden" name="services" value={JSON.stringify(rows)} />
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Your services and prices</span>
        <div className="flex flex-col divide-y divide-line rounded-2xl border border-line">
          {rows.map((r, i) => (
            <div key={i} className="grid gap-2 p-3 sm:grid-cols-[2fr_1.3fr_1.2fr_0.9fr_auto] sm:items-center">
              <input aria-label="Service name" placeholder="e.g. Boiler repair" value={r.title} onChange={(e) => set(i, "title", e.target.value)} className={inputCls} />
              <select aria-label="Category" value={r.categoryId} onChange={(e) => set(i, "categoryId", e.target.value)} className={inputCls}>
                {d.cats.filter((c) => cats.includes(c.id)).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select aria-label="Pricing" value={r.unit} onChange={(e) => set(i, "unit", e.target.value)} className={inputCls}>
                <option value="fixed">Fixed</option>
                <option value="hour">Per hour</option>
                <option value="callout">Call-out</option>
                <option value="quote">Quote only</option>
              </select>
              <input aria-label="Price in pounds" placeholder="£" disabled={r.unit === "quote"} value={r.unit === "quote" ? "" : r.price} onChange={(e) => set(i, "price", e.target.value)} inputMode="decimal" className={inputCls} />
              <button type="button" aria-label="Remove service" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-mist">
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setRows([...rows, { title: "", categoryId: cats[0] ?? "", unit: "fixed", price: "" }])} className="px-4 py-3.5 text-left font-bold text-brand">
            + Add a service
          </button>
        </div>
      </div>
    </>
  );
}

function Area({ d }: { d: Data }) {
  return (
    <>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Base postcode">
          <input name="postcode" defaultValue={d.postcode} required className={cx(inputCls, "uppercase")} />
        </Field>
        <Field label="I travel up to">
          <select name="radius" defaultValue={String(d.radius)} className={inputCls}>
            {[3, 5, 8, 10, 12, 15, 20, 30, 40].map((r) => (
              <option key={r} value={r}>
                {r} km
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Weekly hours</span>
        <HoursFields rows={d.hours.length ? d.hours : [1, 2, 3, 4, 5].map((w) => ({ weekday: w, startMin: 480, endMin: 1080 }))} />
      </div>
    </>
  );
}

function Docs({ d }: { d: Data }) {
  const [docs, setDocs] = useState(d.docs.filter((x) => x.status !== "rejected"));
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const kinds = [
    { type: "id", title: "Photo ID", sub: "Passport or driving licence", required: true },
    { type: "insurance", title: "Public liability insurance", sub: "Certificate showing your cover and dates", required: false },
    { type: "certificate", title: "Trade certificate", sub: "Optional · Gas Safe, NICEIC, etc.", required: false },
  ];
  return (
    <>
      <p className="leading-relaxed text-[#33443D]">We check every pro before they appear in search. Files are stored privately and only Handly&apos;s verification team can see them.</p>
      <input type="hidden" name="docs" value={JSON.stringify(docs.map(({ type, url, name, sizeKb }) => ({ type, url, name, sizeKb })))} />
      {kinds.map((k) => {
        const doc = docs.find((x) => x.type === k.type);
        return (
          <div key={k.type} className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-line-2 p-4">
            <span className={cx("flex h-11 w-11 items-center justify-center rounded-xl", doc ? "bg-green-100 text-done" : "bg-mist text-muted")}>{doc ? <Check size={20} /> : <FileText size={20} />}</span>
            <span className="flex min-w-[200px] flex-1 flex-col">
              <b>
                {k.title}
                {k.required && <span className="text-red-700"> *</span>}
              </b>
              <span className="text-[13px] text-muted">{doc ? `${doc.name} · ${doc.sizeKb} KB${doc.status === "approved" ? " · approved" : ""}` : k.sub}</span>
            </span>
            <input
              ref={(el) => {
                inputs.current[k.type] = el;
              }}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setBusy(k.type);
                setErr("");
                try {
                  const up = await uploadFile(f, "verification");
                  setDocs([...docs.filter((x) => x.type !== k.type), { type: k.type, url: up.url, name: up.name, sizeKb: up.sizeKb, status: "pending" }]);
                } catch (x) {
                  setErr((x as Error).message);
                } finally {
                  setBusy(null);
                }
              }}
            />
            <button type="button" onClick={() => inputs.current[k.type]?.click()} className={btn({ variant: "ghost", size: "sm" })}>
              {busy === k.type ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
              {doc ? "Replace" : "Upload"}
            </button>
          </div>
        );
      })}
      {err && <p className="text-sm font-semibold text-red-700">{err}</p>}
    </>
  );
}

function Payouts({ d }: { d: Data }) {
  const [plan, setPlan] = useState(d.plan);
  const [bank, holder] = d.bank?.split(" · ") ?? ["", ""];
  return (
    <>
      <p className="leading-relaxed text-[#33443D]">Customers pay Handly up front. After each finished job we send your share to your bank every Monday, minus Handly&apos;s commission.</p>
      <div className="flex flex-col gap-3 rounded-2xl border border-line-2 p-4">
        <span className="flex items-center gap-2 font-bold">
          <Landmark size={18} className="text-brand" aria-hidden="true" /> Payout account
        </span>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Bank">
            <select name="bank" defaultValue={bank} required className={inputCls}>
              <option value="" disabled>
                Choose your bank
              </option>
              {BANKS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </Field>
          <Field label="Account holder name">
            <input name="holder" defaultValue={holder} required className={inputCls} />
          </Field>
        </div>
        <span className="text-[13px] text-muted">Payouts go to this account every Monday. You can change it later in settings.</span>
      </div>
      <input type="hidden" name="plan" value={plan} />
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Plan">
        {[
          ["basic", "Basic · free", `${Math.round(d.commission.basic * 100)}% commission per job`],
          ["pro", `Pro · £${d.proPrice / 100}/month`, `${Math.round(d.commission.pro * 100)}% commission and a Featured spot in search`],
        ].map(([k, t, s]) => (
          <button type="button" role="radio" aria-checked={plan === k} key={k} onClick={() => setPlan(k!)} className={cx("flex flex-col gap-1.5 rounded-2xl p-[18px] text-left", plan === k ? "border-2 border-brand bg-brand-50" : "border border-line-2")}>
            <b>{t}</b>
            <span className="text-sm text-muted">{s}</span>
          </button>
        ))}
      </div>
    </>
  );
}
