"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const TABS = [
  ["/account", "My jobs"],
  ["/account/saved", "Saved"],
  ["/account/payments", "Payments"],
  ["/account/notifications", "Notifications"],
  ["/account/settings", "Settings"],
];

export function AccountTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Account" className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1280px] gap-1 overflow-x-auto px-5 sm:px-12">
        {TABS.map(([href, label]) => {
          const on = href === "/account" ? path === "/account" || path.startsWith("/account/jobs") : path.startsWith(href!);
          return (
            <Link key={href} href={href!} aria-current={on ? "page" : undefined} className={cx("whitespace-nowrap px-3.5 py-3 text-sm", on ? "border-b-[3px] border-brand font-bold text-brand" : "font-semibold text-muted hover:text-ink")}>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
