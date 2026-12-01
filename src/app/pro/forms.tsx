"use client";

import { useActionState, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { Field, btn, cx, inputCls } from "@/components/ui";
import { PhotoUploader } from "@/components/uploader";
import { replyReviewAction, saveHoursAction, saveProfileAction, saveServiceAction, type ProState } from "./actions";

function Msg({ s }: { s: ProState }) {
  if (s?.error) return <p role="alert" className="text-sm font-semibold text-red-700">{s.error}</p>;
  if (s?.ok) return <p role="status" className="text-sm font-semibold text-green-700">{s.ok}</p>;
  return null;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function HoursFields({ rows }: { rows: { weekday: number; startMin: number; endMin: number }[] }) {
  const [on, setOn] = useState<Record<number, boolean>>(Object.fromEntries(ORDER.map((d) => [d, rows.some((r) => r.weekday === d)])));
  return (
    <div className="flex flex-col divide-y divide-mist rounded-2xl border border-line">
      {ORDER.map((d) => {
        const r = rows.find((x) => x.weekday === d);
        return (
          <div key={d} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <label className="flex w-36 items-center gap-2.5 font-semibold">
              <input type="checkbox" name={`on_${d}`} checked={on[d]} onChange={() => setOn({ ...on, [d]: !on[d] })} className="h-[18px] w-[18px] accent-brand" />
              {DAYS[d]}
            </label>
            {on[d] ? (
              <span className="flex items-center gap-2 text-sm">
                <input type="time" name={`start_${d}`} defaultValue={hm(r?.startMin ?? 480)} aria-label={`${DAYS[d]} start`} className="rounded-lg border border-line-2 px-2 py-2" />
                to
                <input type="time" name={`end_${d}`} defaultValue={hm(r?.endMin ?? 1080)} aria-label={`${DAYS[d]} end`} className="rounded-lg border border-line-2 px-2 py-2" />
              </span>
            ) : (
              <span className="text-sm text-muted">Not working</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function HoursForm({ rows }: { rows: { weekday: number; startMin: number; endMin: number }[] }) {
  const [state, action, pending] = useActionState(saveHoursAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-3.5">
      <HoursFields rows={rows} />
      <Msg s={state} />
      <button disabled={pending} className={btn({ className: "self-start" })}>
        Save weekly hours
      </button>
    </ActionForm>
  );
}

type Svc = { id: string; title: string; description: string; unit: string; priceFrom: number; minimum: number; durationMins: number; categoryId: string; active: boolean; tiers: number };

export function ServiceForm({ svc, cats, onDone }: { svc?: Svc; cats: { id: string; name: string }[]; onDone?: () => void }) {
  const [state, action, pending] = useActionState(saveServiceAction, undefined);
  const [unit, setUnit] = useState(svc?.unit ?? "fixed");
  return (
    <ActionForm action={action} className="flex flex-col gap-3.5">
      {svc && <input type="hidden" name="id" value={svc.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Service name">
          <input name="title" defaultValue={svc?.title} required className={inputCls} />
        </Field>
        <Field label="Category">
          <select name="categoryId" defaultValue={svc?.categoryId} className={inputCls}>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Short description">
        <input name="description" defaultValue={svc?.description} className={inputCls} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Pricing">
          <select name="unit" value={unit} onChange={(e) => setUnit(e.target.value)} className={inputCls}>
            <option value="fixed">Fixed price</option>
            <option value="hour">Per hour</option>
            <option value="callout">Call-out fee</option>
            <option value="quote">Quote only</option>
          </select>
        </Field>
        {unit !== "quote" && (
          <Field label={unit === "hour" ? "Price per hour (£)" : "Price (£)"} hint={svc?.tiers ? "Changing this resets size prices" : undefined}>
            <input name="price" defaultValue={svc ? (svc.priceFrom / 100).toFixed(0) : ""} inputMode="decimal" required className={inputCls} />
          </Field>
        )}
        {unit === "hour" && (
          <Field label="Minimum hours">
            <input name="minimum" type="number" min={1} max={8} defaultValue={svc?.minimum ?? 2} className={inputCls} />
          </Field>
        )}
        <Field label="Typical length (mins)">
          <input name="duration" type="number" min={30} step={30} defaultValue={svc?.durationMins ?? 120} className={inputCls} />
        </Field>
      </div>
      <Msg s={state} />
      <div className="flex gap-2">
        <button disabled={pending} className={btn()}>
          {svc ? "Save service" : "Add service"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className={btn({ variant: "ghost" })}>
            Close
          </button>
        )}
      </div>
    </ActionForm>
  );
}

export function ServiceEditor({ svc, cats }: { svc: Svc; cats: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="w-full rounded-2xl bg-mist p-4">
      <ServiceForm svc={svc} cats={cats} onDone={() => setOpen(false)} />
    </div>
  ) : (
    <button onClick={() => setOpen(true)} className="text-sm font-semibold text-brand">
      Edit
    </button>
  );
}

export function ReplyForm({ reviewId }: { reviewId: string }) {
  const [state, action, pending] = useActionState(replyReviewAction, undefined);
  const [open, setOpen] = useState(false);
  if (state?.ok) return <Msg s={state} />;
  return open ? (
    <ActionForm action={action} className="flex flex-col gap-2">
      <input type="hidden" name="reviewId" value={reviewId} />
      <textarea name="reply" rows={2} aria-label="Your reply" className={cx(inputCls, "resize-y")} />
      <Msg s={state} />
      <button disabled={pending} className={btn({ size: "sm", className: "self-start" })}>
        Post reply
      </button>
    </ActionForm>
  ) : (
    <button onClick={() => setOpen(true)} className="self-start text-sm font-semibold text-brand">
      Reply publicly
    </button>
  );
}

export function ProfileForm(p: { businessName: string; bio: string; phone: string; radius: number; years: number; gallery: string[] }) {
  const [state, action, pending] = useActionState(saveProfileAction, undefined);
  return (
    <ActionForm action={action} className="flex flex-col gap-4 rounded-2xl bg-white p-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Business name">
          <input name="businessName" defaultValue={p.businessName} className={inputCls} />
        </Field>
        <Field label="Phone">
          <input name="phone" defaultValue={p.phone} className={inputCls} />
        </Field>
        <Field label="Service radius (km)">
          <input name="radius" type="number" min={2} max={50} defaultValue={p.radius} className={inputCls} />
        </Field>
        <Field label="Years trading">
          <input name="yearsTrading" type="number" min={0} defaultValue={p.years} className={inputCls} />
        </Field>
      </div>
      <Field label="Bio">
        <textarea name="bio" rows={4} defaultValue={p.bio} className={cx(inputCls, "resize-y leading-relaxed")} />
      </Field>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">Photos of your work</span>
        <PhotoUploader name="gallery" folder="gallery" max={8} initial={p.gallery} />
      </div>
      <Msg s={state} />
      <button disabled={pending} className={btn({ className: "self-start" })}>
        Save profile
      </button>
    </ActionForm>
  );
}
