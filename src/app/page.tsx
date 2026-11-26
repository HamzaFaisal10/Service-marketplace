import { SiteFooter, SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[60vh] bg-mist" />
      <SiteFooter />
    </>
  );
}
