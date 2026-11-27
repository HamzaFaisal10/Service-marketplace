import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Privacy() {
  return (
    <ProsePage
      title="Privacy policy"
      intro="How Handly uses your information, in plain English. Handly follows UK GDPR."
      sections={[
        { h: "What we collect", p: "Your name, email, postcode and job details so pros can quote and attend. Pros also give business details and verification documents." },
        { h: "Who can see it", p: "Your full address is only shared with the pro you book. Verification documents are stored privately and only Handly's verification team can view them." },
        { h: "Payments", p: "Card details are handled by our payment processor. Handly only stores the card brand and last four digits." },
        { h: "Your rights", p: "You can download or delete your data at any time from Settings, or by emailing privacy@handly.co.uk." },
      ]}
    />
  );
}
