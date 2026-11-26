import "server-only";
import { db, schema } from "@/db";

/**
 * Every event creates an in-app notification. The notification centre doubles as the
 * email outbox, so the platform works without an email provider account.
 */
export async function notify(userId: string, n: { type: string; title: string; body?: string; href?: string; email?: boolean }) {
  await db.insert(schema.notifications).values({
    userId,
    type: n.type,
    title: n.title,
    body: n.body ?? "",
    href: n.href ?? null,
    emailSubject: n.email === false ? null : n.title,
  });
}
