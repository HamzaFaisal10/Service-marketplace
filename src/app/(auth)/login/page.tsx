import Link from "next/link";
import type { Metadata } from "next";
import { Hammer, Home, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/ui";
import { LoginForm } from "../forms";
import { quickLoginAction } from "../actions";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const quick = [
    { role: "customer", title: "Continue as customer", sub: "Sarah Khan · Leeds", Icon: Home, tint: "bg-blue-100 text-blue-800" },
    { role: "provider", title: "Continue as provider", sub: "Patel Plumbing & Heating", Icon: Hammer, tint: "bg-amber-100 text-amber-800" },
    { role: "admin", title: "Continue as admin", sub: "Handly operations", Icon: ShieldCheck, tint: "bg-violet-100 text-violet-800" },
  ];
  return (
    <div className="flex min-h-screen flex-col bg-mist">
      <header className="px-5 py-5 sm:px-12">
        <Logo />
      </header>
      <main className="flex flex-1 justify-center px-5 pb-16 pt-4">
        <div className="flex w-full max-w-[460px] flex-col gap-5 rounded-3xl bg-white p-7 shadow-[0_20px_50px_rgba(16,32,26,.08)] sm:p-10">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-[32px] font-bold">Welcome back</h1>
            <span className="text-muted">
              New to Handly?{" "}
              <Link href="/signup" className="font-bold text-brand">
                Create an account
              </Link>
            </span>
          </div>
          <LoginForm next={next} />
          <div className="flex items-center gap-3 text-[13px] text-subtle">
            <span className="h-px flex-1 bg-line" />
            Quick sign-in
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="flex flex-col gap-2.5">
            {quick.map((q) => (
              <form key={q.role} action={quickLoginAction}>
                <input type="hidden" name="role" value={q.role} />
                <button className="flex w-full items-center gap-3 rounded-xl border border-line-2 px-3.5 py-3 text-left hover:border-brand hover:bg-brand-50">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${q.tint}`}>
                    <q.Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="flex flex-col text-sm">
                    <b>{q.title}</b>
                    <span className="text-[13px] text-muted">{q.sub}</span>
                  </span>
                  <span className="ml-auto font-bold text-brand">→</span>
                </button>
              </form>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
