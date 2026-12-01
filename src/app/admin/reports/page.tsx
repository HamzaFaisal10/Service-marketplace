import Link from "next/link";
import type { Metadata } from "next";
import { byCategory, byCity, monthly } from "@/lib/admin-queries";
import { BarChart } from "@/components/bar-chart";
import { PageTitle, cx } from "@/components/ui";
import { gbp } from "@/lib/format";

export const metadata: Metadata = { title: "Reports" };

export default async function Reports({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { days: d } = await searchParams;
  const days = [30, 90, 365].includes(Number(d)) ? Number(d) : 90;
  const [cats, cities, months] = await Promise.all([byCategory(days), byCity(days), monthly(12)]);
  const total = cats.reduce((s, c) => s + c.gmv, 0);
  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Reports">
        <div className="flex gap-1 rounded-xl bg-white p-1 text-sm font-semibold">
          {[30, 90, 365].map((x) => (
            <Link key={x} href={`/admin/reports?days=${x}`} className={cx("rounded-lg px-3 py-2", x === days && "bg-ink text-white")}>{x === 365 ? "12 months" : `${x} days`}</Link>
          ))}
        </div>
        <a href={`/admin/reports/export?type=categories&days=${days}`} className="rounded-xl border border-line-2 bg-white px-4 py-2.5 text-sm font-semibold">Export CSV</a>
      </PageTitle>
      <section className="flex flex-col gap-2 rounded-2xl bg-white p-5">
        <h2 className="font-bold">GMV by month (completed jobs)</h2>
        <div className="max-w-[760px]">
          <BarChart data={months.map((m) => ({ label: new Date(`${m.month}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }), value: m.gmv }))} format={(v) => (v >= 100000 ? `£${(v / 100000).toFixed(1)}k` : gbp(v))} label="Monthly GMV" />
        </div>
      </section>
      <div className="flex flex-wrap gap-5">
        <section className="min-w-0 flex-[1_1_440px] overflow-x-auto rounded-2xl bg-white p-5">
          <h2 className="mb-2 font-bold">By category</h2>
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-muted"><tr className="border-b border-line"><th className="py-2">Category</th><th className="py-2 text-right">Jobs</th><th className="py-2 text-right">GMV</th><th className="py-2 text-right">Revenue</th><th className="py-2 text-right">Share</th></tr></thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c.name} className="border-b border-mist last:border-0">
                  <td className="py-2.5 font-semibold">{c.name}</td><td className="py-2.5 text-right">{c.jobs}</td><td className="py-2.5 text-right">{gbp(c.gmv)}</td><td className="py-2.5 text-right">{gbp(c.fees)}</td><td className="py-2.5 text-right">{total ? Math.round((c.gmv / total) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="min-w-0 flex-[1_1_360px] overflow-x-auto rounded-2xl bg-white p-5">
          <h2 className="mb-2 font-bold">By city</h2>
          <table className="w-full min-w-[340px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-muted"><tr className="border-b border-line"><th className="py-2">City</th><th className="py-2 text-right">Jobs</th><th className="py-2 text-right">GMV</th><th className="py-2 text-right">Verified pros</th></tr></thead>
            <tbody>
              {cities.map((c) => (
                <tr key={c.city} className="border-b border-mist last:border-0"><td className="py-2.5 font-semibold">{c.city}</td><td className="py-2.5 text-right">{c.jobs}</td><td className="py-2.5 text-right">{gbp(c.gmv)}</td><td className="py-2.5 text-right">{c.pros}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
