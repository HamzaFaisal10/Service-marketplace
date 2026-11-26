import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { ForgotForm } from "../forms";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPage() {
  return (
    <div className="flex min-h-screen flex-col bg-mist">
      <header className="px-5 py-5 sm:px-12">
        <Logo />
      </header>
      <main className="flex flex-1 justify-center px-5 pb-16 pt-4">
        <div className="flex w-full max-w-[460px] flex-col gap-5 rounded-3xl bg-white p-7 sm:p-10">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-[30px] font-bold">Reset your password</h1>
            <p className="text-muted">Enter your email and we&apos;ll send you a link to choose a new password.</p>
          </div>
          <ForgotForm />
          <Link href="/login" className="text-center text-sm font-semibold">
            Back to log in
          </Link>
        </div>
      </main>
    </div>
  );
}
