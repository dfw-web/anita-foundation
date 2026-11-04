"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { NAV_LINKS } from "@/lib/site";
import { CloseIcon, MenuIcon } from "./Icons";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-white px-4 py-2"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
        <span>Menu</span>
      </button>

      <nav
        id={id}
        aria-label="Main"
        hidden={!open}
        className="on-sky absolute inset-x-0 top-full border-t-2 border-white/80 shadow-lg"
      >
        <ul className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                  prefetch={false}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-3 hover:underline"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
