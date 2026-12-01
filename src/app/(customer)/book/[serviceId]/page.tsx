import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/auth";
import { availableSlots } from "@/lib/jobs";
import { getSettings } from "@/lib/settings";
import { BookForm } from "./form";

export const metadata: Metadata = { title: "Book a service" };

export default async function BookPage({ params, searchParams }: { params: Promise<{ serviceId: string }>; searchParams: Promise<{ go?: string }> }) {
  const { serviceId } = await params;
  const { go } = await searchParams;
  if (go && go !== serviceId) redirect(`/book/${go}`);
  const user = await currentUser();
  if (!user) redirect(`/login?next=/book/${serviceId}`);
  const service = await db.query.services.findFirst({ where: eq(schema.services.id, serviceId) });
  if (!service || service.unit === "quote") notFound();
  const pro = await db.query.providers.findFirst({ where: eq(schema.providers.userId, service.providerId) });
  if (!pro || pro.verificationStatus !== "approved") notFound();
  if (user.role !== "customer")
    return (
      <>
        <SiteHeader />
        <main className="mx-auto max-w-xl px-5 py-20 text-center">
          <h1 className="font-display text-3xl font-bold">Bookings are made from customer accounts</h1>
          <p className="mt-3 text-muted">You&apos;re signed in as a {user.role}. Log out and continue as a customer to book this service.</p>
        </main>
      </>
    );
  const [slots, s] = await Promise.all([availableSlots(pro.userId, service.durationMins), getSettings()]);
  return (
    <div className="min-h-screen bg-mist">
      <SiteHeader active="Find a pro" />
      <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 pb-16 pt-7 sm:px-12">
        <div className="flex flex-col gap-1.5">
          <Link href={`/pros/${pro.slug}`} className="text-sm font-semibold text-brand">
            ← {pro.businessName}
          </Link>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Book: {service.title}</h1>
        </div>
        <BookForm
          service={{ id: service.id, title: service.title, unit: service.unit, priceFrom: service.priceFrom, minimum: service.minimum, durationMins: service.durationMins, options: service.options }}
          pro={{ name: pro.businessName, rating: pro.ratingAvg, count: pro.ratingCount, hue: pro.hue }}
          slots={slots}
          serviceFee={s.serviceFee}
          defaults={{ postcode: user.postcode ?? "", address: "" }}
          credit={user.creditPence}
        />
      </main>
    </div>
  );
}
