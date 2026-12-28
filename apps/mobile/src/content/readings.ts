import { getSuttasInOrder, isSuttaSlug, SUTTAS, type Locale } from "@plain-dharma/content";
import { getMoreSutta, MORE_SUTTAS } from "@plain-dharma/content/more";

import type { TalkSlug } from "./talk";

/**
 * The daily reading is a whole talk: every published one in turn, then round again. A new
 * talk joins as soon as it is in SUTTAS or MORE_SUTTAS. The extra ones have no Chinese.
 */
const talks = (locale: Locale): readonly TalkSlug[] =>
  locale === "en" ? [...SUTTAS, ...MORE_SUTTAS] : SUTTAS;

/** The talk for a day: the same for everyone, by the calendar date where they are. */
export function readingFor(locale: Locale, date: Date): TalkSlug {
  const list = talks(locale);
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  return list[day % list.length];
}

/** Its title and the line about it, for the card on Home and the notification. */
export function readingCard(locale: Locale, slug: TalkSlug): { title: string; teaser: string } {
  return isSuttaSlug(slug)
    ? getSuttasInOrder(locale).find((t) => t.slug === slug)!
    : getMoreSutta(slug);
}
