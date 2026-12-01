import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { PageTitle } from "@/components/ui";
import { SettingsForm } from "./form";

export const metadata: Metadata = { title: "Commission & plans" };

export default async function Commission() {
  const s = await getSettings();
  return (
    <div className="flex max-w-[760px] flex-col gap-5">
      <PageTitle title="Commission & plans" />
      <SettingsForm basic={s.commission.basic * 100} pro={s.commission.pro * 100} serviceFee={s.serviceFee / 100} deposit={s.depositPct * 100} autoRelease={s.autoReleaseHours} proPrice={s.proPlanPrice / 100} />
    </div>
  );
}
