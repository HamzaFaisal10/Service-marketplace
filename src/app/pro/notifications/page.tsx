import type { Metadata } from "next";
import { requireProvider } from "@/lib/auth";
import { NotificationsList } from "@/components/notifications-list";

export const metadata: Metadata = { title: "Notifications" };

export default async function Notifications() {
  const { user } = await requireProvider();
  return <NotificationsList userId={user.id} />;
}
