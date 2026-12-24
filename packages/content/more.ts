// "More suttas": translations published on the website alongside the core six.
//
// Kept out of SUTTAS on purpose. That tuple also drives the book, audiobook,
// mobile app and ZH edition, and every entry there needs an illustration,
// narration and a Chinese text. An entry here needs only an English MDX file
// (more/en/<slug>.mdx) and the Pāli root (more/pali/<slug>.json, SuttaCentral's
// bilara format), plus a loader line in src/content/more.ts.

export const MORE_SUTTAS = ["naked-kassapa", "seeing-clearly"] as const;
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
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/sn12.17" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/SN/SN12_17.html",
      },
    ],
  },
  "seeing-clearly": {
    slug: "seeing-clearly",
    title: "What It Means to See Clearly",
    subtitle:
      "A monk named Kaccāna asks the Buddha what seeing clearly really means.",
    teaser: "Right view: not “everything exists,” and not “nothing exists.”",
    paliName: "Kaccānagotta Sutta",
    reference: "SN 12.15",
    seoTitle: "Kaccānagotta Sutta (SN 12.15) in Plain English",
    seoDescription:
      "The Kaccānagotta Sutta (SN 12.15) in plain modern English, with the original Pāli: the Buddha explains right view, between existence and non-existence. Free to read and share.",
    updated: "2026-12-25",
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/sn12.15" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/SN/SN12_15.html",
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
