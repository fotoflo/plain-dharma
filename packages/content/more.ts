// "More suttas": translations published on the website and in the app alongside
// the core six.
//
// Kept out of SUTTAS on purpose. That tuple also drives the book, audiobook and
// ZH edition, and every entry there needs an illustration, narration and a
// Chinese text. An entry here needs only an English MDX file
// (more/en/<slug>.mdx) and the Pāli root (more/pali/<slug>.json, SuttaCentral's
// bilara format), plus a line in each loader: more-pali.ts, src/content/more.ts
// (web) and apps/mobile/src/content/markdown.ts (app).

import type { SuttaSlug } from "./index";

export const MORE_SUTTAS = ["naked-kassapa", "kaccana", "two-kinds-of-thought", "prince-abhaya", "advice-to-rahula", "trades", "eight-excuses", "stop-bad-thoughts"] as const;
export type MoreSuttaSlug = (typeof MORE_SUTTAS)[number];

export type PathStep = {
  number: number;
  /** URL segment, from the traditional name (what people search for). */
  slug: string;
  /** Our name for the step, worded as in the First Talk. */
  title: string;
  /** The traditional English name. */
  name: string;
  pali: string;
  /** A core sutta for this step. It keeps its own top-level URL. */
  core?: SuttaSlug;
  /** Talks for this step, served at /path/<step>/<sutta>. */
  suttas: readonly MoreSuttaSlug[];
};

export const PATH_STEPS: readonly PathStep[] = [
  { number: 1, slug: "right-view", title: "Seeing clearly", name: "Right view", pali: "sammā-diṭṭhi", suttas: ["kaccana"] },
  { number: 2, slug: "right-intention", title: "Living with intention", name: "Right intention", pali: "sammā-saṅkappa", suttas: ["two-kinds-of-thought", "stop-bad-thoughts"] },
  { number: 3, slug: "right-speech", title: "Speaking honestly", name: "Right speech", pali: "sammā-vācā", suttas: ["prince-abhaya"] },
  { number: 4, slug: "right-action", title: "Acting decently", name: "Right action", pali: "sammā-kammanta", suttas: ["advice-to-rahula"] },
  { number: 5, slug: "right-livelihood", title: "Earning a living that does no harm", name: "Right livelihood", pali: "sammā-ājīva", suttas: ["trades"] },
  { number: 6, slug: "right-effort", title: "Making steady effort", name: "Right effort", pali: "sammā-vāyāma", suttas: [] },
  { number: 7, slug: "right-mindfulness", title: "Staying mindful", name: "Right mindfulness", pali: "sammā-sati", core: "mindfulness", suttas: [] },
  { number: 8, slug: "right-concentration", title: "Focusing deeply", name: "Right concentration", pali: "sammā-samādhi", suttas: [] },
];

/** Talks that aren't a step on the path, as grouped on /more-suttas. */
export const MORE_SUTTA_GROUPS: readonly {
  title: string;
  suttas: readonly MoreSuttaSlug[];
}[] = [
  { title: "What the Buddha found", suttas: ["naked-kassapa"] },
  { title: "Appendix", suttas: ["eight-excuses"] },
];

export const OFF_PATH_SUTTAS: readonly MoreSuttaSlug[] =
  MORE_SUTTA_GROUPS.flatMap((g) => g.suttas);

export function getPathStep(slug: MoreSuttaSlug): PathStep | undefined {
  return PATH_STEPS.find((s) => s.suttas.includes(slug));
}

/** The one URL a sutta lives at: under its path step, or in /more-suttas. */
export function moreSuttaPath(slug: MoreSuttaSlug): string {
  const step = getPathStep(slug);
  return step ? `/path/${step.slug}/${slug}` : `/more-suttas/${slug}`;
}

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
  kaccana: {
    slug: "kaccana",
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
  "two-kinds-of-thought": {
    slug: "two-kinds-of-thought",
    title: "Two Kinds of Thought",
    subtitle:
      "Before he woke up, the Buddha sorted his thoughts into two piles.",
    teaser: "Whatever you keep thinking about, that's the way your mind leans.",
    paliName: "Dvedhāvitakka Sutta",
    reference: "MN 19",
    seoTitle: "Dvedhāvitakka Sutta (MN 19) in Plain English",
    seoDescription:
      "The Dvedhāvitakka Sutta (MN 19) in plain modern English, with the original Pāli: how the Buddha sorted his thoughts into two kinds before he woke up. Free to read and share.",
    updated: "2026-12-25",
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/mn19" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/MN/MN19.html",
      },
    ],
  },
  "prince-abhaya": {
    slug: "prince-abhaya",
    title: "With Prince Abhaya",
    subtitle:
      "A prince is sent to trap the Buddha with a question about hard truths.",
    teaser: "When should you say something people don't want to hear?",
    paliName: "Abhayarājakumāra Sutta",
    reference: "MN 58",
    seoTitle: "Abhayarājakumāra Sutta (MN 58) in Plain English",
    seoDescription:
      "The Abhayarājakumāra Sutta (MN 58) in plain modern English, with the original Pāli: when to say something true that people don't want to hear. Free to read and share.",
    updated: "2026-12-25",
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/mn58" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/MN/MN58.html",
      },
    ],
  },
  "advice-to-rahula": {
    slug: "advice-to-rahula",
    title: "Advice to Rāhula",
    subtitle:
      "The Buddha teaches his seven-year-old son about lying, with a pot of water, an elephant, and a mirror.",
    teaser: "Before, while, and after: look at what you do.",
    paliName: "Ambalaṭṭhikarāhulovāda Sutta",
    reference: "MN 61",
    seoTitle: "The Buddha's Advice to His Son Rahula (MN 61)",
    seoDescription:
      "The Buddha's advice to his son Rāhula (MN 61) in plain modern English, with the original Pāli: on lying, and looking at what you do. Free to read and share.",
    updated: "2026-12-26",
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/mn61" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/MN/MN61.html",
      },
    ],
  },
  trades: {
    slug: "trades",
    title: "Trades",
    subtitle: "Five kinds of business to stay out of.",
    teaser: "The shortest talk here: how not to earn a living.",
    paliName: "Vaṇijjā Sutta",
    reference: "AN 5.177",
    seoTitle: "Vaṇijjā Sutta (AN 5.177) in Plain English",
    seoDescription:
      "The Vaṇijjā Sutta (AN 5.177) in plain modern English, with the original Pāli: the five kinds of business the Buddha told his followers to stay out of. Free to read and share.",
    updated: "2026-12-26",
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/an5.177" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/AN/AN5_177.html",
      },
    ],
  },
  "eight-excuses": {
    slug: "eight-excuses",
    title: "Eight Excuses to Lie Down",
    subtitle:
      "Eight good excuses for being lazy, and the same eight as reasons to practice.",
    teaser: "Too hungry, too full, too tired: there's always a reason to lie down.",
    paliName: "Kusītārambhavatthu Sutta",
    reference: "AN 8.80",
    seoTitle: "Kusītārambhavatthu Sutta (AN 8.80) in Plain English",
    seoDescription:
      "The Kusītārambhavatthu Sutta (AN 8.80) in plain modern English, with the original Pāli: eight excuses for being lazy, and eight reasons to practice. Free to read and share.",
    updated: "2026-12-27",
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/an8.80" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/AN/AN8_95.html",
      },
    ],
  },
  "stop-bad-thoughts": {
    slug: "stop-bad-thoughts",
    title: "How to Stop Bad Thoughts",
    subtitle: "Five things to try when a bad thought won't leave.",
    teaser: "Swap it, question it, ignore it, ease off, or grit your teeth.",
    paliName: "Vitakkasaṇṭhāna Sutta",
    reference: "MN 20",
    seoTitle: "How to Stop Bad Thoughts: The Buddha's Five Ways (MN 20)",
    seoDescription:
      "The Buddha's five ways to stop bad thoughts, in plain modern English, with the original Pāli. This is the Vitakkasaṇṭhāna Sutta (MN 20). Free to read and share.",
    updated: "2026-12-27",
    links: [
      { label: "SuttaCentral", url: "https://suttacentral.net/mn20" },
      {
        label: "Thanissaro Bhikkhu (dhammatalks.org)",
        url: "https://www.dhammatalks.org/suttas/MN/MN20.html",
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
