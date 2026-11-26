"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

export function MobileMenu({ links, signedIn }: { links: { href: string; label: string }[]; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line">
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full border-b border-line bg-white px-5 py-4 shadow-lg">
          <nav className="flex flex-col gap-1 text-base font-semibold" aria-label="Mobile">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 hover:bg-mist">
                {l.label}
              </Link>
            ))}
            {!signedIn && (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 hover:bg-mist">Log in</Link>
                <Link href="/signup" onClick={() => setOpen(false)} className="rounded-lg bg-brand px-3 py-3 text-center text-white">Sign up</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
