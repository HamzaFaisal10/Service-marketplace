import { requireProvider } from "@/lib/auth";
import { PageTitle } from "@/components/ui";

export default async function ProHome() {
  const { provider } = await requireProvider();
  return <PageTitle title={`Welcome, ${provider.businessName}`} />;
}
