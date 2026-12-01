import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { PageTitle } from "@/components/ui";
import { gbp2 } from "@/lib/format";
import { SettingsForm } from "./form";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings() {
  const user = await requireUser("customer");
  return (
    <div className="flex max-w-[720px] flex-col gap-6">
      <PageTitle title="Settings" />
      <SettingsForm name={user.name} email={user.email} phone={user.phone ?? ""} postcode={user.postcode ?? ""} />
      <div className="flex flex-col gap-2 rounded-2xl bg-white p-6">
        <b className="text-lg">Invite friends, get £10</b>
        <p className="text-sm text-muted">Share your code. When a friend signs up with it, you both get £10 off your next booking.</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-xl bg-mist px-4 py-2.5 font-mono text-lg font-bold tracking-widest">{user.referralCode}</span>
          {user.creditPence > 0 && <span className="text-sm font-semibold text-green-700">You have {gbp2(user.creditPence)} credit</span>}
        </div>
      </div>
    </div>
  );
}
