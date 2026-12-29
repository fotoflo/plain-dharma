"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LineIcon } from "@/components/icons";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { getStrings } from "@plain-dharma/content/strings";
import { getLocaleFromPathname, localizedHref } from "@/lib/locale-href";

export function Header() {
  const pathname = usePathname() ?? "/";
  const locale = getLocaleFromPathname(pathname);
  const s = getStrings(locale);

  // The same as the app's tabs, with the rest under "More". Download and Remix are
  // EN-only — we keep them pointing at /download and /remix regardless of the current
  // locale so ZH readers can still find them (the remix assets cover both locales).
  // Ask isn't offered in Chinese: a question in Chinese finds nothing useful yet.
  const LINKS = [
    { href: localizedHref(locale, "read"), label: s.nav.read },
    { href: localizedHref(locale, "listen"), label: s.audio.listen },
    ...(locale === "en" ? [{ href: "/ask", label: "Ask" }] : []),
    { href: "/download", label: s.nav.download },
  ];
  const MORE = [
    { href: localizedHref(locale, "about"), label: s.nav.about },
    { href: localizedHref(locale, "glossary"), label: s.nav.glossary },
    { href: localizedHref(locale, "contribute"), label: s.nav.contribute },
    { href: "/remix", label: s.nav.remix },
  ];

  const [open, setOpen] = useState(false);
  const more = useRef<HTMLDetailsElement>(null);

  // The "More" list closes on a click anywhere, on a link in it, and on Escape.
  useEffect(() => {
    const close = (e: Event) => {
      const list = more.current;
      if (!list?.open || (e instanceof KeyboardEvent && e.key !== "Escape")) return;
      // Its own button opens and closes it by itself.
      if (e.type === "click" && list.querySelector("summary")?.contains(e.target as Node)) return;
      list.open = false;
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header data-site-chrome className="relative z-40 w-full border-b border-divider/80 bg-paper">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-8 px-6 py-5">
          <Logo size={36} />

          <nav className="font-sans hidden items-center gap-6 text-sm sm:flex sm:gap-8">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-ink hover:text-accent no-underline hover:no-underline"
              >
                {l.label}
              </Link>
            ))}
            <details ref={more} className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1 text-ink hover:text-accent [&::-webkit-details-marker]:hidden">
                {s.nav.more}
                <LineIcon name="down" className="h-3 w-3 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="absolute right-0 top-full z-50 mt-3 min-w-44 rounded-xl border border-divider bg-sheet py-2 shadow-lg">
                {MORE.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="block px-5 py-2.5 text-ink no-underline hover:text-accent hover:no-underline"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
            <LocaleSwitcher />
            <ThemeToggle />
          </nav>

          <div className="flex items-center gap-1 sm:hidden">
            <LocaleSwitcher />
            <ThemeToggle />
            <button
              type="button"
              aria-label={open ? s.nav.closeMenu : s.nav.openMenu}
              aria-expanded={open}
              aria-controls="mobile-nav-panel"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink/70 transition-colors hover:bg-divider/40 hover:text-accent"
            >
              {open ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6l-12 12" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {open && (
          <nav
            id="mobile-nav-panel"
            className="font-sans absolute left-0 right-0 top-full border-b border-divider/80 bg-paper shadow-lg sm:hidden"
          >
            <ul className="mx-auto flex w-full max-w-5xl flex-col px-6 py-2">
              {[...LINKS, ...MORE].map((l) => (
                <li key={l.href} className="border-b border-divider/40 last:border-b-0">
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="block py-4 text-base text-ink hover:text-accent no-underline hover:no-underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      {open && (
        <button
          type="button"
          aria-label={s.nav.closeMenu}
          tabIndex={-1}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-black/30 sm:hidden"
        />
      )}
    </>
  );
}
