// "More suttas": translations published on the website alongside the core six.
//
// Kept out of SUTTAS on purpose. That tuple also drives the book, audiobook,
// mobile app and ZH edition, and every entry there needs an illustration,
// narration and a Chinese text. An entry here needs only an English MDX file
// (more/en/<slug>.mdx) and the Pāli root (more/pali/<slug>.json, SuttaCentral's
// bilara format), plus a loader line in src/content/more.ts.

export const MORE_SUTTAS = ["naked-kassapa"] as const;
export type MoreSuttaSlug = (typeof MORE_SUTTAS)[number];

export type MoreSuttaMeta = {
  slug: MoreSuttaSlug;
  title: string;
  subtitle: string;
  teaser: string;
  paliName: string;
  /** Pāli Canon reference, e.g. "SN 12.17". */
  reference: string;
  seoTitle: string;
  seoDescription: string;
  /** YYYY-MM-DD of the last text change. Used by the sitemap. */
  updated: string;
  /** Where the English fills in or interprets the Pāli. */
  notes: string[];
  links: { label: string; url: string }[];
};

const META: Record<MoreSuttaSlug, MoreSuttaMeta> = {
  "naked-kassapa": {
    slug: "naked-kassapa",
    title: "Kassapa the Naked Ascetic",
    subtitle:
      "A holy man stops the Buddha in the street and asks who causes our suffering.",
    teaser: "Who causes our suffering? The Buddha says no to every option.",
    paliName: "Acelakassapa Sutta",
    reference: "SN 12.17",
    seoTitle: "Acelakassapa Sutta (SN 12.17) in Plain English",
    seoDescription:
      "The Acelakassapa Sutta (SN 12.17) in plain modern English, with the original Pāli: a naked ascetic asks the Buddha who causes suffering. Free to read and share.",
    updated: "2026-12-25",
    notes: [
      "The Pāli shortens the chain of causes and Kassapa's words of praise with “and so on.” The rising chain and the praise are filled in here from their standard wording.",
      "“Suffering arises from causes, one leading to the next” is a bridge added for clarity. The Pāli goes straight from “the middle” to the first step.",
      "The Pāli only names the two extremes: “eternal” (sassata) and “cutting off” (uccheda). The English spells out what each one means.",
      "Kassapa repeats every question and answer in full before he asks to be taught. That recap is shortened here.",
      "Kassapa says “Master Gotama” until he asks to be taught, then switches to “sir.” The Pāli makes the same shift, from bho gotama to bhante.",
    ],
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/sn12.17" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/SN/SN12_17.html",
      },
    ],
  },
};

export function isMoreSuttaSlug(value: string): value is MoreSuttaSlug {
  return (MORE_SUTTAS as readonly string[]).includes(value);
}

export function getMoreSutta(slug: MoreSuttaSlug): MoreSuttaMeta {
  return META[slug];
}

export function getMoreSuttas(): MoreSuttaMeta[] {
  return MORE_SUTTAS.map((slug) => META[slug]);
}
