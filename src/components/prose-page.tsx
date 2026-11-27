import { SiteFooter, SiteHeader } from "./site-header";

export function ProsePage({ title, intro, sections }: { title: string; intro: string; sections: { h: string; p: string }[] }) {
  return (
    <>
      <SiteHeader />
      <div className="mx-auto flex max-w-[820px] flex-col gap-8 px-5 py-14 sm:px-12">
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-4xl font-extrabold">{title}</h1>
          <p className="text-lg text-[#3E4F48]">{intro}</p>
        </div>
        {sections.map((s) => (
          <section key={s.h} className="flex flex-col gap-2">
            <h2 className="text-xl font-bold">{s.h}</h2>
            <p className="leading-relaxed text-[#33443D]">{s.p}</p>
          </section>
        ))}
      </div>
      <SiteFooter />
    </>
  );
}
