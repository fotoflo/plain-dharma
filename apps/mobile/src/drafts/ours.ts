import { getSuttasInOrder } from "@plain-dharma/content";
import { getMoreSutta, MORE_SUTTAS } from "@plain-dharma/content/more";
import { PALI_SOURCE } from "@plain-dharma/content/source";

import { draftReference, type DraftSummary } from "./api";

export type Ours = { key: string; title: string; line: string; reference: string };

/** The talks a person translated and checked: the six, and the more suttas. */
export const OURS: Ours[] = [
  ...getSuttasInOrder("en").map((t) => ({
    key: t.slug,
    title: t.title,
    line: t.teaser,
    reference: PALI_SOURCE[t.slug].ref,
  })),
  ...MORE_SUTTAS.map((slug) => {
    const m = getMoreSutta(slug);
    return { key: slug, title: m.title, line: m.teaser, reference: m.reference };
  }),
];

const SMALL = new Set(["the", "and", "you", "your", "how", "what", "with", "for", "about", "not", "are"]);

const words = (query: string) =>
  (query.toLowerCase().match(/[\p{L}\p{N}.]+/gu) ?? []).filter((w) => w.length > 2 && !SMALL.has(w));

const matches = (text: string, query: string) => {
  const w = words(query);
  if (w.length === 0) return query.trim() === "";
  const t = text.toLowerCase();
  return w.some((x) => t.includes(x));
};

/**
 * Search both kinds. With `humanOnly` the drafts are left out: only talks a person edited.
 */
export function findSuttas(
  query: string,
  humanOnly: boolean,
  drafts: DraftSummary[],
  limit = 60,
): { ours: Ours[]; drafts: DraftSummary[] } {
  return {
    ours: OURS.filter((o) => matches(`${o.title} ${o.line} ${o.reference}`, query)),
    drafts: humanOnly
      ? []
      : drafts
          .filter((d) =>
            matches(
              `${d.title} ${d.subtitle} ${d.paliName} ${draftReference(d.uid)} ${d.category} ${d.tags.join(" ")}`,
              query,
            ),
          )
          .slice(0, limit),
  };
}
