import Link from "next/link";
import type { Metadata } from "next";
import { CreditCard, ShieldCheck, Star } from "lucide-react";
import { Logo } from "@/components/ui";
import { SignupForm } from "../forms";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ role?: string; next?: string }> }) {
  const { role, next } = await searchParams;
  return (
    <div className="flex min-h-screen flex-wrap bg-white">
      <aside className="flex min-w-0 flex-[1_1_440px] flex-col gap-8 bg-brand px-8 py-10 text-white sm:px-14">
        <Logo dark />
        <div className="mt-auto flex max-w-[460px] flex-col gap-5">
          <h1 className="font-display text-[40px] font-extrabold leading-[1.05] sm:text-[46px]">One account for booking help or finding work.</h1>
          <ul className="flex flex-col gap-3.5 text-base text-[#D4EBE1]">
            <li className="flex items-center gap-2.5"><ShieldCheck size={18} className="text-accent" aria-hidden="true" />Every pro is ID-checked and insured</li>
            <li className="flex items-center gap-2.5"><CreditCard size={18} className="text-accent" aria-hidden="true" />Payments held until the job is done</li>
            <li className="flex items-center gap-2.5"><Star size={18} className="text-accent" aria-hidden="true" />Reviews only from completed jobs</li>
          </ul>
        </div>
        <p className="rounded-2xl bg-[#095C42] p-5 text-[15px] leading-relaxed text-[#E6F3EE]">
          Pros keep 85–90% of every job, get paid every Monday, and only pay a subscription if they choose the Pro plan.{" "}
          <Link href="/pricing" className="font-bold text-white underline">See pricing</Link>
        </p>
      </aside>
      <main className="flex min-w-0 flex-[1_1_560px] justify-center px-6 py-12 sm:px-14">
        <div className="flex w-full max-w-[480px] flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-[32px] font-bold">Create your account</h2>
            <span className="text-muted">
              Already have one?{" "}
              <Link href="/login" className="font-bold text-brand">
                Log in
              </Link>
            </span>
          </div>
          <SignupForm defaultRole={role === "pro" ? "provider" : "customer"} next={next} />
        </div>
      </main>
    </div>
  );
}
