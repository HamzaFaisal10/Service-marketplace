import Link from "next/link";
import type { Metadata } from "next";
import { requireProvider } from "@/lib/auth";
import { PageTitle, btn } from "@/components/ui";
import { ProfileForm } from "../forms";

export const metadata: Metadata = { title: "Profile & settings" };

export default async function Settings() {
  const { user, provider } = await requireProvider();
  return (
    <div className="flex max-w-[860px] flex-col gap-5">
      <PageTitle title="Profile & settings">
        <Link href={`/pros/${provider.slug}`} className={btn({ variant: "ghost" })}>Preview public profile</Link>
      </PageTitle>
      <ProfileForm businessName={provider.businessName} bio={provider.bio} phone={user.phone ?? ""} radius={provider.serviceRadiusKm} years={provider.yearsTrading} gallery={provider.gallery} />
      <div className="rounded-2xl bg-white p-6 text-sm text-muted">
        Login email: <b className="text-ink">{user.email}</b> · Base postcode: <b className="text-ink">{provider.basePostcode}</b> · Payouts: <b className="text-ink">{provider.payoutBank ?? "Not connected"}</b>
      </div>
    </div>
  );
}
