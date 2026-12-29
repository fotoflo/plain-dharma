/**
 * Where the reader last was, reading or listening, for Home's "Carry on". One place for
 * the whole site: the newest wins, and hearing all six clears it. Kept in this browser only.
 */

import type { Locale } from "@/content";
import { isTalkSlug, type TalkSlug } from "@plain-dharma/content/talk";

import { saved } from "./saved";

export type Place = {
  locale: Locale;
  slug: TalkSlug;
  sectionId: string;
  /** Not for the beginning, which has no heading. */
  sectionTitle?: string;
};

const store = saved<Place>("pd-place", (raw) => {
  const p = raw as Partial<Place> | null;
  return p?.slug && isTalkSlug(p.slug) && p.sectionId && (p.locale === "en" || p.locale === "zh")
    ? (p as Place)
    : null;
});

export const usePlace = store.use;
export const clearPlace = () => store.set(null);

export function savePlace(locale: Locale, slug: TalkSlug, id: string, title?: string) {
  // The closing line is only a line, and the title and preface are the talk's beginning.
  if (id === "drop") return;
  const sectionId = id === "title" || id === "preface" ? "opening" : id;
  const now = store.get();
  if (now?.locale === locale && now.slug === slug && now.sectionId === sectionId) return;
  store.set({
    locale,
    slug,
    sectionId,
    ...(sectionId !== "opening" && title ? { sectionTitle: title } : {}),
  });
}
