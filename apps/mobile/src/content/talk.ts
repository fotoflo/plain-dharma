import { getMeta, isSuttaSlug, type Locale, type SuttaSlug } from "@plain-dharma/content";
import {
  getMoreSutta,
  isMoreSuttaSlug,
  moreSuttaPath,
  type MoreSuttaSlug,
} from "@plain-dharma/content/more";

/**
 * Any talk the reader can open: the six core talks, plus the "More suttas".
 * The extra ones have English text and Pāli only (no Chinese, audio or
 * illustration), so anything about those stays typed on SuttaSlug.
 */
export type TalkSlug = SuttaSlug | MoreSuttaSlug;

export function isTalkSlug(value: string): value is TalkSlug {
  return isSuttaSlug(value) || isMoreSuttaSlug(value);
}

export type TalkHeader = { title: string; subtitle: string; kicker: string };

export function getTalkHeader(locale: Locale, slug: TalkSlug): TalkHeader {
  if (isMoreSuttaSlug(slug)) {
    const m = getMoreSutta(slug);
    return { title: m.title, subtitle: m.subtitle, kicker: `${m.paliName} · ${m.reference}` };
  }
  const m = getMeta(locale, slug);
  return { title: m.title, subtitle: m.subtitle, kicker: m.kicker_override ?? m.pali_name };
}

/** Where the talk lives on plaindharma.com. In the app every talk is /<slug>. */
export function talkWebPath(slug: string): string {
  return isMoreSuttaSlug(slug) ? moreSuttaPath(slug) : `/${slug}`;
}
