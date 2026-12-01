import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { buildSteps } from "@/components/job/timeline";

export async function getJobView(jobId: string) {
  const job = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, jobId) });
  if (!job) return null;
  const [category, provider, providerUser, customer, quotes, pays, payout, review, dispute, msgs, refunds] = await Promise.all([
    db.query.categories.findFirst({ where: eq(schema.categories.id, job.categoryId) }),
    job.providerId ? db.query.providers.findFirst({ where: eq(schema.providers.userId, job.providerId) }) : null,
    job.providerId ? db.query.users.findFirst({ where: eq(schema.users.id, job.providerId) }) : null,
    db.query.users.findFirst({ where: eq(schema.users.id, job.customerId) }),
    db.select().from(schema.quotes).where(eq(schema.quotes.jobId, jobId)).orderBy(asc(schema.quotes.createdAt)),
    db.select().from(schema.payments).where(eq(schema.payments.jobId, jobId)).orderBy(asc(schema.payments.createdAt)),
    db.query.payouts.findFirst({ where: eq(schema.payouts.jobId, jobId) }),
    db.query.reviews.findFirst({ where: eq(schema.reviews.jobId, jobId) }),
    db.query.disputes.findFirst({ where: eq(schema.disputes.jobId, jobId), orderBy: desc(schema.disputes.createdAt) }),
    db.select().from(schema.messages).where(eq(schema.messages.jobId, jobId)).orderBy(asc(schema.messages.createdAt)),
    db.select().from(schema.refunds).where(eq(schema.refunds.jobId, jobId)),
  ]);
  const paidTotal = pays.reduce((s, p) => s + p.amount, 0);
  const refunded = refunds.reduce((s, r) => s + r.amount, 0);
  const firstQuote = quotes[0];
  const steps = buildSteps(job, {
    quoteCount: quotes.length,
    firstQuoteMins: firstQuote ? Math.round((firstQuote.createdAt.getTime() - job.createdAt.getTime()) / 60000) : null,
    proFirst: providerUser?.name.split(" ")[0],
    paidTotal,
    payout: payout?.amount ?? null,
    reviewed: !!review,
    dispute: dispute ? { createdAt: dispute.createdAt, status: dispute.status } : null,
    refunded,
  });
  const messages = msgs.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, imageUrl: m.imageUrl, system: m.system, createdAt: m.createdAt.toISOString(), readAt: m.readAt?.toISOString() ?? null }));
  return { job, category, provider, providerUser, customer, quotes, payments: pays, payout, review, dispute, messages, refunds, paidTotal, refunded, steps };
}
