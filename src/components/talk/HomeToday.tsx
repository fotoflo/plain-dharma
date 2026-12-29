"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { LineIcon } from "@/components/icons";
import type { Locale } from "@/content";
import { localizedHref } from "@/lib/locale-href";
import { usePlace } from "@/lib/place";
import { readingCard, readingFor } from "@plain-dharma/content/readings";
import { getStrings } from "@plain-dharma/content/strings";
import { getTalkHeader, talkWebPath, type TalkSlug } from "@plain-dharma/content/talk";

const CARD =
  "group flex min-h-32 items-center gap-3 rounded-2xl border border-divider bg-sheet p-5 text-ink no-underline transition-colors hover:border-accent hover:no-underline";

/** Coming back to the tab on another day brings that day's reading. */
const onReturn = (l: () => void) => {
  document.addEventListener("visibilitychange", l);
  return () => document.removeEventListener("visibilitychange", l);
};
const today = () => new Date().toDateString();

/**
 * "Carry on", for a reader who has started something, and today's reading. Both depend on
 * the browser (what was read, and the date there), so the prerendered page holds the space.
 */
export function HomeToday({ locale }: { locale: Locale }) {
  const s = getStrings(locale);
  const day = useSyncExternalStore(onReturn, today, () => null);
  const saved = usePlace();
  const place = saved?.locale === locale ? saved : null;
  const reading = day ? readingFor(locale, new Date(day)) : null;

  return (
    <section className={`mx-auto mt-14 grid max-w-4xl gap-4 ${place ? "sm:grid-cols-2" : ""}`}>
      {place && (
        // What this reader was reading is theirs, so analytics don't get it.
        <div className="ph-no-capture">
          <Card
            href={`${hrefOf(locale, place.slug)}${place.sectionId === "opening" ? "" : `#${encodeURIComponent(place.sectionId)}`}`}
            label={s.app.carryOn}
            title={getTalkHeader(locale, place.slug).title}
            line={place.sectionTitle ?? s.audio.trackOpening}
          />
        </div>
      )}
      {reading ? (
        <Card href={hrefOf(locale, reading)} label={s.app.todaysReading} {...lineOf(locale, reading)} />
      ) : (
        <div className={CARD} aria-hidden="true" />
      )}
    </section>
  );
}

const hrefOf = (locale: Locale, slug: TalkSlug) => localizedHref(locale, talkWebPath(slug));

function lineOf(locale: Locale, slug: TalkSlug) {
  const { title, teaser } = readingCard(locale, slug);
  return { title, line: teaser };
}

function Card({ href, label, title, line }: { href: string; label: string; title: string; line: string }) {
  return (
    <Link href={href} className={`${CARD} h-full`}>
      <span className="min-w-0 flex-1">
        <span className="block font-sans text-sm text-link">{label}</span>
        <span className="mt-0.5 block font-serif text-2xl font-bold leading-tight group-hover:text-accent">{title}</span>
        <span className="mt-1 block font-serif text-base leading-snug text-ink/80">{line}</span>
      </span>
      <LineIcon name="chevron" className="h-5 w-5 shrink-0 text-link" />
    </Link>
  );
}
