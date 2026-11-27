import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <ProsePage
      title="Terms of use"
      intro="The rules that keep Handly fair for customers and pros."
      sections={[
        { h: "Bookings", p: "A booking is a contract between the customer and the pro. Handly provides the platform, holds payments and helps resolve disputes." },
        { h: "Payments and fees", p: "Customers pay a service fee per booking. Pros pay a commission on each completed job, set by their plan." },
        { h: "Cancellations", p: "Customers can cancel for free more than 48 hours before a booking. Pros who cancel repeatedly may be removed from search." },
        { h: "Reviews", p: "Only customers with a completed job can leave a review. Pros can reply once. Reviews that break our guidelines are removed." },
      ]}
    />
  );
}
