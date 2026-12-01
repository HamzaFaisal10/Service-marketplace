import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { SiteHeader } from "@/components/site-header";
import { currentUser } from "@/lib/auth";
import { getCategories } from "@/lib/queries";
import { PostJobForm } from "./form";

export const metadata: Metadata = { title: "Post a job" };

export default async function PostJobPage({ searchParams }: { searchParams: Promise<{ category?: string; pro?: string }> }) {
  const q = await searchParams;
  const user = await currentUser();
  const qs = new URLSearchParams(q as Record<string, string>).toString();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/post-job${qs ? `?${qs}` : ""}`)}`);
  const cats = await getCategories();
  const pro = q.pro ? await db.query.providers.findFirst({ where: eq(schema.providers.slug, q.pro) }) : null;
  return (
    <div className="min-h-screen bg-mist">
      <SiteHeader active="Post a job" />
      <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 pb-16 pt-7 sm:px-12">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Post a job, get quotes</h1>
          <span className="text-base text-muted">
            {pro ? `${pro.businessName} will be asked to quote, along with other verified pros nearby.` : "Describe the job once. Verified pros near you send their price."}
          </span>
        </div>
        {user.role !== "customer" ? (
          <p className="rounded-2xl bg-white p-6">You&apos;re signed in as a {user.role}. Jobs are posted from customer accounts.</p>
        ) : (
          <PostJobForm
            cats={cats.map((c) => ({ id: c.id, slug: c.slug, name: c.name, fields: c.fieldSchema }))}
            initial={cats.find((c) => c.slug === q.category)?.id ?? cats[1]?.id ?? cats[0]!.id}
            pro={pro?.slug}
            postcode={user.postcode ?? ""}
          />
        )}
      </main>
    </div>
  );
}
