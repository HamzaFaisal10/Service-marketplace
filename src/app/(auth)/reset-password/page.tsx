import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { ResetForm } from "../forms";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col bg-mist">
      <header className="px-5 py-5 sm:px-12">
        <Logo />
      </header>
      <main className="flex flex-1 justify-center px-5 pb-16 pt-4">
        <div className="flex w-full max-w-[460px] flex-col gap-5 rounded-3xl bg-white p-7 sm:p-10">
          <h1 className="font-display text-[30px] font-bold">Choose a new password</h1>
          <ResetForm token={token ?? ""} />
        </div>
      </main>
    </div>
  );
}
