import Link from "next/link";
import { and, desc, eq, isNull } from "drizzle-orm";
import { Bell, CreditCard, Inbox, MessageSquare, ShieldAlert, Star, Wallet } from "lucide-react";
import { db, schema } from "@/db";
import { cx, Empty } from "./ui";
import { timeAgo } from "@/lib/format";

const ICON: Record<string, typeof Bell> = { quote: Inbox, request: Inbox, message: MessageSquare, payment: CreditCard, receipt: CreditCard, refund: CreditCard, payout: Wallet, review: Star, dispute: ShieldAlert };

export async function NotificationsList({ userId }: { userId: string }) {
  const rows = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, userId)).orderBy(desc(schema.notifications.createdAt)).limit(80);
  const unread = rows.filter((r) => !r.readAt).length;
  // Opening the list marks everything as read; this render still highlights what was new.
  if (unread) await db.update(schema.notifications).set({ readAt: new Date() }).where(and(eq(schema.notifications.userId, userId), isNull(schema.notifications.readAt)));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-bold">Notifications</h1>
          <span className="text-sm text-muted">Bookings, quotes, payments and messages, newest first.</span>
        </div>
        {unread > 0 && <span className="rounded-full bg-brand-100 px-3 py-1.5 text-sm font-bold text-brand">{unread} new</span>}
      </div>
      {rows.length ? (
        <div className="overflow-hidden rounded-2xl bg-white">
          {rows.map((n) => {
            const I = ICON[n.type] ?? Bell;
            const body = (
              <>
                <span className={cx("flex h-10 w-10 flex-none items-center justify-center rounded-xl", n.readAt ? "bg-mist text-muted" : "bg-brand-100 text-brand")}>
                  <I size={18} aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <b className={cx("text-[15px]", !n.readAt && "text-ink")}>{n.title}</b>
                  {n.body && <span className="text-sm text-muted">{n.body}</span>}
                </span>
                <span className="flex flex-none flex-col items-end gap-1 text-xs text-subtle">
                  {timeAgo(n.createdAt)}
                </span>
                {!n.readAt && <span className="h-2.5 w-2.5 flex-none rounded-full bg-brand" aria-label="Unread" />}
              </>
            );
            const cls = cx("flex items-center gap-3.5 border-b border-mist px-5 py-4 last:border-0", !n.readAt && "bg-[#FAFCFB]");
            return n.href ? (
              <Link key={n.id} href={n.href} className={cx(cls, "text-ink hover:bg-mist")}>
                {body}
              </Link>
            ) : (
              <div key={n.id} className={cls}>
                {body}
              </div>
            );
          })}
        </div>
      ) : (
        <Empty title="You're all caught up" />
      )}
    </div>
  );
}
