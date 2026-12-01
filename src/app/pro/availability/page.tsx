import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireProvider } from "@/lib/auth";
import { PageTitle, btn, inputCls } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { HoursForm } from "../forms";
import { addTimeOffAction, removeTimeOffAction } from "../actions";

export const metadata: Metadata = { title: "Availability" };

export default async function Availability() {
  const { user } = await requireProvider();
  const rows = await db.select().from(schema.availability).where(eq(schema.availability.providerId, user.id));
  const today = new Date().toISOString().slice(0, 10);
  const off = (await db.select().from(schema.timeOff).where(eq(schema.timeOff.providerId, user.id)).orderBy(asc(schema.timeOff.date))).filter((o) => o.date >= today);
  return (
    <div className="flex max-w-[860px] flex-col gap-6">
      <PageTitle title="Availability" />
      <section className="flex flex-col gap-3.5 rounded-2xl bg-white p-6">
        <div className="flex flex-col gap-1">
          <b className="text-lg">Weekly hours</b>
          <span className="text-sm text-muted">Customers can only book instant services inside these hours.</span>
        </div>
        <HoursForm rows={rows} />
      </section>
      <section className="flex flex-col gap-3.5 rounded-2xl bg-white p-6">
        <b className="text-lg">Days off</b>
        <form action={addTimeOffAction} className="flex flex-wrap items-end gap-2.5">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Date
            <input type="date" name="date" min={today} required className={inputCls} />
          </label>
          <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold">
            Note (optional)
            <input name="note" placeholder="Holiday" className={inputCls} />
          </label>
          <button className={btn()}>Add day off</button>
        </form>
        {off.length ? (
          <ul className="flex flex-col divide-y divide-mist">
            {off.map((o) => (
              <li key={o.id} className="flex items-center justify-between py-2.5">
                <span>
                  <b>{fmtDate(new Date(`${o.date}T12:00:00Z`), "day")}</b> {o.note && <span className="text-muted">· {o.note}</span>}
                </span>
                <form action={removeTimeOffAction}>
                  <input type="hidden" name="id" value={o.id} />
                  <button className="text-sm font-semibold text-red-700">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-sm text-muted">No days off booked.</span>
        )}
      </section>
    </div>
  );
}
