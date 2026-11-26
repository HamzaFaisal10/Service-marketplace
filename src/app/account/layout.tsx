import { requireUser } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireUser("customer");
  return (
    <div className="min-h-screen bg-mist">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] px-5 pb-16 pt-7 sm:px-12">{children}</main>
    </div>
  );
}
