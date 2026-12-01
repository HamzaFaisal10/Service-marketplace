"use client";

import { ActionForm } from "@/components/action-form";
import { useActionState, useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { ServiceOptions } from "@/db/schema";
import { Avatar, Field, btn, cx, inputCls } from "@/components/ui";
import { bookAction } from "../../actions";

const gbp = (p: number) => `£${(p / 100).toFixed(2)}`;
const tz = "Europe/London";

export function BookForm({
  service, pro, slots, serviceFee, defaults, credit,
}: {
  service: { id: string; title: string; unit: string; priceFrom: number; minimum: number; durationMins: number; options: ServiceOptions };
  pro: { name: string; rating: number; count: number; hue: number };
  slots: { date: string; weekday: number; slots: string[] }[];
  serviceFee: number;
  defaults: { postcode: string; address: string };
  credit: number;
}) {
  const tiers = service.options.tiers ?? [];
  const addons = (service.options.addons ?? []).filter((a) => a.price > 0);
  const [tier, setTier] = useState(tiers[0]?.label ?? "");
  const [hours, setHours] = useState(service.minimum);
  const [picked, setPicked] = useState<string[]>([]);
  const firstDay = slots.find((d) => d.slots.length)?.date ?? slots[0]?.date ?? "";
  const [day, setDay] = useState(firstDay);
  const [slot, setSlot] = useState("");
  const [state, action, pending] = useActionState(bookAction, undefined);

  const lines = useMemo(() => {
    const out: { label: string; amount: number }[] = [];
    if (tiers.length) {
      const t = tiers.find((x) => x.label === tier) ?? tiers[0]!;
      out.push({ label: `${service.title}, ${t.label}`, amount: t.price });
    } else if (service.unit === "hour") out.push({ label: `${hours} hours × ${gbp(service.priceFrom)}`, amount: hours * service.priceFrom });
    else out.push({ label: service.unit === "callout" ? `${service.title} call-out` : service.title, amount: service.priceFrom });
    for (const a of addons) if (picked.includes(a.label)) out.push({ label: a.label, amount: a.price });
    return out;
  }, [tier, hours, picked, tiers, addons, service]);
  const sub = lines.reduce((s, l) => s + l.amount, 0);
  const total = sub + serviceFee;
  const duration = service.unit === "hour" ? hours * 60 : service.durationMins;
  const dayData = slots.find((d) => d.date === day);
  const selBtn = (on: boolean) => cx("rounded-[10px] px-4 py-2.5 font-semibold", on ? "border-2 border-brand bg-brand-100 font-bold text-brand" : "border border-line-2 bg-white text-ink hover:bg-mist");

  return (
    <ActionForm action={action} className="flex flex-wrap items-start gap-6">
      <input type="hidden" name="serviceId" value={service.id} />
      <input type="hidden" name="tier" value={tier} />
      <input type="hidden" name="hours" value={hours} />
      <input type="hidden" name="slot" value={slot} />
      {picked.map((p) => (
        <input key={p} type="hidden" name="addons" value={p} />
      ))}
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
        {(tiers.length > 0 || service.unit === "hour" || addons.length > 0) && (
          <section className="flex flex-col gap-4 rounded-[18px] bg-white p-6">
            <h2 className="text-lg font-bold">1. Options</h2>
            {tiers.length > 0 && (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
                {tiers.map((t) => (
                  <button type="button" role="radio" aria-checked={tier === t.label} key={t.label} onClick={() => setTier(t.label)} className={selBtn(tier === t.label)}>
                    {t.label} · {gbp(t.price).replace(".00", "")}
                  </button>
                ))}
              </div>
            )}
            {service.unit === "hour" && (
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold">Hours</span>
                <button type="button" aria-label="Fewer hours" onClick={() => setHours(Math.max(service.minimum, hours - 1))} className="h-11 w-11 rounded-xl border border-line-2 text-xl">−</button>
                <b className="w-8 text-center text-lg">{hours}</b>
                <button type="button" aria-label="More hours" onClick={() => setHours(Math.min(10, hours + 1))} className="h-11 w-11 rounded-xl border border-line-2 text-xl">+</button>
                <span className="text-sm text-muted">Minimum {service.minimum}</span>
              </div>
            )}
            {addons.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-sm font-semibold">Add-ons</span>
                {addons.map((a) => {
                  const on = picked.includes(a.label);
                  return (
                    <label key={a.label} className={cx("flex items-center gap-3 rounded-xl px-3.5 py-3", on ? "border-[1.5px] border-brand bg-brand-50" : "border border-line-2")}>
                      <input type="checkbox" checked={on} onChange={() => setPicked(on ? picked.filter((x) => x !== a.label) : [...picked, a.label])} className="h-[18px] w-[18px] accent-brand" />
                      <span className="flex-1">{a.label}</span>
                      <b>+ {gbp(a.price).replace(".00", "")}</b>
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        )}
        <section className={cx("flex flex-col gap-4 rounded-[18px] bg-white p-6", state?.field === "slot" && "ring-2 ring-red-400")}>
          <h2 className="text-lg font-bold">2. Date and time</h2>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {slots.map((d) => {
              const dt = new Date(`${d.date}T12:00:00Z`);
              const full = d.slots.length === 0;
              return (
                <button
                  type="button"
                  key={d.date}
                  disabled={full}
                  onClick={() => { setDay(d.date); setSlot(""); }}
                  className={cx(
                    "flex flex-col items-center gap-0.5 rounded-xl px-1 py-2.5 text-[13px]",
                    full ? "bg-[#F2F5F4] text-[#7c8b85]" : day === d.date ? "bg-brand text-white" : "border border-line-2 bg-white",
                  )}
                >
                  {dt.toLocaleDateString("en-GB", { weekday: "short", timeZone: tz })}
                  <b className="text-lg">{dt.getUTCDate()}</b>
                  <span>{full ? "Full" : `${d.slots.length} slot${d.slots.length === 1 ? "" : "s"}`}</span>
                </button>
              );
            })}
          </div>
          {dayData && dayData.slots.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {dayData.slots.map((sl) => (
                <button type="button" key={sl} onClick={() => setSlot(sl)} className={selBtn(slot === sl)}>
                  {new Date(sl).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", timeZone: tz })}
                </button>
              ))}
            </div>
          )}
          <span className="text-sm text-muted">Takes about {duration >= 60 ? `${Math.round(duration / 60)} hour${duration >= 120 ? "s" : ""}` : `${duration} minutes`}.</span>
        </section>
        <section className="flex flex-col gap-3.5 rounded-[18px] bg-white p-6">
          <h2 className="text-lg font-bold">3. Address and notes</h2>
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <Field label="Address">
              <input name="address" defaultValue={defaults.address} placeholder="14 Ash Grove, Headingley" required className={inputCls} />
            </Field>
            <Field label="Postcode">
              <input name="postcode" defaultValue={defaults.postcode} required className={cx(inputCls, "uppercase")} />
            </Field>
          </div>
          <Field label="Notes for the pro (optional)">
            <textarea name="notes" rows={3} placeholder="Parking, access, keys, anything they should know" className={cx(inputCls, "resize-y")} />
          </Field>
        </section>
      </div>
      <aside className="flex min-w-[280px] flex-[1_1_320px] flex-col gap-3.5 rounded-[18px] bg-white p-6 lg:sticky lg:top-24">
        <div className="flex items-center gap-3">
          <Avatar name={pro.name} hue={pro.hue} size={48} square />
          <div className="flex flex-col">
            <b>{pro.name}</b>
            <span className="text-[13px] text-muted">
              {pro.count ? <><b className="text-star">★ {pro.rating.toFixed(1)}</b> · </> : null}✓ Verified
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-2.5 border-y border-line py-3.5 text-[15px]">
          {lines.map((l) => (
            <span key={l.label} className="flex justify-between gap-3">
              <span>{l.label}</span>
              <b>{gbp(l.amount)}</b>
            </span>
          ))}
          <span className="flex justify-between text-muted">
            <span>Service fee</span>
            <span>{gbp(serviceFee)}</span>
          </span>
        </div>
        <span className="flex items-baseline justify-between text-lg">
          <b>Total</b>
          <b className="font-display text-2xl">{gbp(total)}</b>
        </span>
        {credit > 0 && <span className="text-sm font-semibold text-green-700">Your {gbp(credit)} credit is applied at checkout.</span>}
        {slot && (
          <span className="text-sm text-muted">
            {new Date(slot).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: tz })}
          </span>
        )}
        {state?.error && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700">{state.error}</p>}
        <button disabled={pending || !slot} className={btn({ size: "lg" })}>
          {pending ? "Reserving…" : slot ? "Continue to pay" : "Pick a time to continue"}
        </button>
        <span className="flex gap-2 text-[13px] leading-snug text-muted">
          <ShieldCheck size={16} className="flex-none text-brand" aria-hidden="true" />
          Free cancellation up to 48 hours before. Payment is held until you confirm the job is done.
        </span>
      </aside>
    </ActionForm>
  );
}
