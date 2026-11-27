import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";

export const metadata: Metadata = { title: "Help centre" };

export default function Help() {
  return (
    <ProsePage
      title="Help centre"
      intro="Answers to the questions customers and pros ask most."
      sections={[
        { h: "When is my payment taken?", p: "When you book or accept a quote. Handly holds the money and only releases it to the pro after you mark the job complete, or 72 hours after they finish if you take no action." },
        { h: "What does the 30% deposit option do?", p: "You pay 30% of the total when you book. The remaining 70% is charged to the same card when you confirm the job is complete." },
        { h: "Something went wrong with my job", p: "Open a dispute from the job page before marking it complete. The payment stays on hold while our team reviews messages, photos and both sides of the story, then refunds you in full or in part, or releases the payment to the pro." },
        { h: "How are pros verified?", p: "Every pro uploads photo ID and, where relevant, insurance and trade certificates. Our team checks each document before the pro appears in search and gets the Verified badge." },
        { h: "How do pros get paid?", p: "Released payments, minus Handly's commission, are paid out every Monday to the bank account the pro connected during onboarding." },
        { h: "Can I cancel?", p: "Yes. Cancel more than 48 hours before the booking for a full refund from your job page." },
      ]}
    />
  );
}
