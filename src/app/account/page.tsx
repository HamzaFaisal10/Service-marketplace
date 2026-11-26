import { requireUser } from "@/lib/auth";
import { PageTitle } from "@/components/ui";

export default async function AccountHome() {
  const user = await requireUser("customer");
  return <PageTitle title="My jobs" eyebrow={`Hi ${user.name.split(" ")[0]}`} />;
}
