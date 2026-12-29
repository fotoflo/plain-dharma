"use client";

import { useEffect, useRef } from "react";

import type { Locale } from "@/content";
import { isFollowing } from "@/lib/follow";
import { savePlace } from "@/lib/place";
import { finishReading, startReading } from "@/lib/reads";
import { clearWords, forgetWords, showWords, wordsFor } from "@/lib/words";
import type { TalkSlug } from "@plain-dharma/content/talk";

/** Three times a normal reading pace, in characters a second. */
const FASTEST: Record<Locale, number> = { en: 70, zh: 20 };

/** Where the reader has come to once the page is still. */
const STILL_MS = 150;

/**
 * Goes straight after a talk's text, and does three quiet things there:
 *
 * - Counts a reading, when the reader gets to the end by hand and has had the page open
 *   long enough to have read it. Flicking to the end doesn't count, and neither does the
 *   page following the narration. Going back to the top starts another.
 * - Remembers the section at the top of the screen, for Home's "Carry on".
 * - Shows the words an Ask answer pointed to.
 */
export function ReadingTracker({ locale, slug }: { locale: Locale; slug: TalkSlug }) {
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const text = document.getElementById("opening");
    if (!text) return;
    const { hash, search, pathname } = window.location;
    const words = wordsFor(pathname);
    const from = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;

    // From where this visit starts to the end.
    const rest = document.createRange();
    rest.selectNodeContents(text);
    if (from && text.contains(from)) rest.setStartBefore(from);
    const wait = (rest.toString().length / FASTEST[locale]) * 1000;

    let enough = false;
    let clock: ReturnType<typeof setTimeout> | undefined;
    const atEnd = () => (end.current?.getBoundingClientRect().top ?? Infinity) <= window.innerHeight;
    const check = () => {
      if (enough && atEnd() && !isFollowing()) finishReading(slug);
    };
    const startClock = () => {
      enough = false;
      clearTimeout(clock);
      clock = setTimeout(() => {
        enough = true;
        check();
      }, wait);
    };
    // Opened part-way, to carry on or from a shared link: still the same reading.
    if (!from && !words && !new URLSearchParams(search).has("h")) startReading(slug);
    startClock();

    const remember = () => {
      const headings = [...text.querySelectorAll<HTMLElement>("h2[id], h3[id]")];
      const on = headings.findLast((h) => h.getBoundingClientRect().top <= 120);
      savePlace(locale, slug, on?.id ?? "opening", on?.textContent ?? undefined);
    };

    let before = window.scrollY;
    let still: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(still);
      still = setTimeout(() => {
        // The player remembers the place while it leads.
        if (isFollowing()) return;
        remember();
        check();
        // A page that fits on the screen has no top to go back to.
        if (!atEnd() && window.scrollY <= 40 && before > 40) {
          startReading(slug);
          startClock();
        }
        before = window.scrollY;
      }, STILL_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // After Next has put the new page at its top.
    const show = setTimeout(() => {
      const main = document.querySelector("main");
      if (words && main) showWords(words, main);
      forgetWords();
      remember();
    }, 50);

    return () => {
      clearTimeout(clock);
      clearTimeout(still);
      clearTimeout(show);
      window.removeEventListener("scroll", onScroll);
      clearWords();
    };
  }, [locale, slug]);

  return <div ref={end} />;
}
