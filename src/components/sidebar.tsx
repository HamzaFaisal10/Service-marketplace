"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle, BarChart3, Bell, Briefcase, CalendarDays, Clock, CreditCard, Grid2x2, Home, Inbox, Landmark,
  LogOut, Menu, MessageSquare, Percent, PoundSterling, Settings, ShieldCheck, Star, Users, Wrench, X,
} from "lucide-react";
import { Avatar, Logo, cx } from "./ui";

const ICONS = { AlertTriangle, BarChart3, Bell, Briefcase, CalendarDays, Clock, CreditCard, Grid2x2, Home, Inbox, Landmark, MessageSquare, Percent, PoundSterling, Settings, ShieldCheck, Star, Users, Wrench };
export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number; exact?: boolean };

export function Sidebar({
  items, label, who, sub, hue, home, logout,
}: { items: NavItem[]; label: string; who: string; sub: string; hue: number; home: string; logout: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isOn = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(i.href + "/"));
  const nav = (
    <nav className="flex flex-col gap-0.5" aria-label={label}>
      {items.map((i) => {
        const I = ICONS[i.icon];
        const on = isOn(i);
        return (
          <Link
            key={i.href + i.label}
            href={i.href}
            onClick={() => setOpen(false)}
            aria-current={on ? "page" : undefined}
            className={cx("flex items-center gap-3 rounded-[10px] px-3.5 py-[11px] text-[15px]", on ? "bg-brand-100 font-bold text-brand" : "font-medium text-[#33443D] hover:bg-mist")}
          >
            <I size={18} aria-hidden="true" />
            {i.label}
            {!!i.badge && <span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{i.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
  const footer = (
    <div className="mt-auto flex flex-col gap-2">
      <div className="flex items-center gap-2.5 rounded-xl bg-mist p-3">
        <Avatar name={who} hue={hue} size={38} />
        <span className="flex min-w-0 flex-col text-sm">
          <b className="truncate">{who}</b>
          <span className="truncate text-xs text-muted">{sub}</span>
        </span>
      </div>
      <form action={logout}>
        <button className="flex w-full items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-sm font-semibold text-muted hover:bg-mist">
          <LogOut size={16} aria-hidden="true" /> Log out
        </button>
      </form>
    </div>
  );
  return (
    <>
      <div className="sticky top-0 z-[1000] flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
        <Logo href={home} />
        <button aria-label="Open menu" onClick={() => setOpen(true)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line">
          <Menu size={20} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-[1100] flex lg:hidden">
          <div className="flex w-[280px] flex-col gap-5 overflow-y-auto bg-white p-4">
            <div className="flex items-center justify-between">
              <Logo href={home} />
              <button aria-label="Close menu" onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line">
                <X size={20} />
              </button>
            </div>
            {nav}
            {footer}
          </div>
          <button aria-label="Close menu" className="flex-1 bg-black/40" onClick={() => setOpen(false)} />
        </div>
      )}
      <aside className="sticky top-0 hidden h-screen w-[256px] flex-none flex-col gap-5 overflow-y-auto border-r border-line bg-white px-4 py-5 lg:flex">
        <div className="px-1.5">
          <Logo href={home} />
        </div>
        <span className="px-3.5 text-[11px] font-bold uppercase tracking-[.08em] text-subtle">{label}</span>
        {nav}
        {footer}
      </aside>
    </>
  );
}
