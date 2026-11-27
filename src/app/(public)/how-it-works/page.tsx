import Link from "next/link";
import type { Metadata } from "next";
import { CreditCard, MessageSquare, Search, ShieldCheck, Star, Wallet } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { btn } from "@/components/ui";

export const metadata: Metadata = { title: "How it works" };

const STEPS = [
  { Icon: Search, title: "Find the right pro", body: "Search by postcode to see verified pros who cover your street, with real starting prices, reviews from completed jobs and how fast they reply." },
  { Icon: MessageSquare, title: "Book or get quotes", body: "Fixed-price services can be booked straight away. For anything else, post the job once and compare quotes side by side." },
  { Icon: CreditCard, title: "Pay safely", body: "Pay in full or a 30% deposit. Handly holds the money. The pro can see it's paid but can't receive it yet." },
  { Icon: ShieldCheck, title: "Track the job", body: "Chat with your pro and follow every step on the job timeline: accepted, paid, in progress, completed." },
  { Icon: Wallet, title: "Confirm, then we pay the pro", body: "When you mark the job complete we release the payment. If you do nothing, it's released 72 hours after the pro finishes. Something wrong? Open a dispute and we step in." },
  { Icon: Star, title: "Review", body: "Rate quality, punctuality and value. Only customers with a completed job can review, so every rating is real." },
];

export default function HowItWorks() {
  return (
    <>
      <SiteHeader active="How it works" />
      <section className="bg-mist px-5 py-14 sm:px-12">
        <div className="mx-auto flex max-w-[1000px] flex-col gap-4">
          <h1 className="font-display text-4xl font-extrabold sm:text-5xl">How Handly works</h1>
          <p className="max-w-2xl text-lg text-[#3E4F48]">From search to review, your money is protected at every step.</p>
        </div>
      </section>
      <div className="mx-auto flex max-w-[1000px] flex-col gap-4 px-5 py-14 sm:px-12">
        <ol className="flex flex-col gap-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-5 rounded-2xl border border-line p-6">
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand-100 text-brand">
                <s.Icon size={22} aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1.5">
                <b className="text-lg">
                  {i + 1}. {s.title}
                </b>
                <p className="leading-relaxed text-[#33443D]">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/search" className={btn({ size: "lg" })}>Find a pro</Link>
          <Link href="/post-job" className={btn({ size: "lg", variant: "outline" })}>Post a job</Link>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
