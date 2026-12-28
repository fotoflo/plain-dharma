import type { Locale } from "@plain-dharma/content";
import { cutReading, READINGS } from "@plain-dharma/content/readings";

import { sectionToRuns } from "@/marginalia/sectionRuns";

import { getSuttaMarkdown } from "./markdown";
import type { TalkSlug } from "./talk";

/** One day's passage, in the published words of its talk. */
export type DailyReading = {
  id: string;
  slug: TalkSlug;
  /** The section it comes from, to open the talk there. */
  sectionId: string;
  markdown: string;
};

const cache: Partial<Record<Locale, DailyReading[]>> = {};

function readings(locale: Locale): DailyReading[] {
  return (cache[locale] ??= READINGS.flatMap((r) => {
    if (!r[locale]) return [];
    const cut = cutReading(r, locale, getSuttaMarkdown(locale, r.slug));
    return cut ? [{ id: r.id, slug: r.slug, ...cut }] : [];
  }));
}

/** The reading for a day: the same for everyone, by the calendar date where they are. */
export function readingFor(locale: Locale, date: Date): DailyReading {
  const list = readings(locale);
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  return list[day % list.length];
}

export function getReading(locale: Locale, id: string): DailyReading | undefined {
  return readings(locale).find((r) => r.id === id);
}

/** How it begins, as plain text, for the card on Home and the notification. */
export function readingStart(reading: DailyReading, length = 170): string {
  const text = sectionToRuns(reading.markdown).plainText.replace(/\s+/g, " ").trim();
  if (text.length <= length) return text;
  const cut = text.slice(0, length);
  // Chinese has no spaces to stop at.
  const space = cut.lastIndexOf(" ");
  return `${(space > length / 2 ? cut.slice(0, space) : cut).replace(/[\s.,;:—。，；：]+$/, "")}…`;
}
