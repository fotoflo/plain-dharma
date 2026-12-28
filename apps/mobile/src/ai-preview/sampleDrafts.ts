/**
 * SAMPLE DATA for the AI screens (see flag.ts). The real drafts are being made
 * on feat/draft-suttas, one JSON file per sutta with the same three texts per
 * passage: our English, Bhikkhu Sujato's, and the Pāli.
 */

import { getSuttasInOrder } from "@plain-dharma/content";
import { getMoreSutta, MORE_SUTTAS } from "@plain-dharma/content/more";
import { PALI_SOURCE } from "@plain-dharma/content/source";

import { topicsOf, type Topics } from "@/content/topics";

export type DraftPassage = { en: string; sujato: string; pali: string };

export type Draft = {
  id: string;
  title: string;
  line: string;
  paliName: string;
  reference: string;
  /** Words a reader might search for that aren't in the title or line. */
  about: string;
  category: string;
  tags: string[];
  /** What readers have given so far, and what one review costs, in dollars. */
  raised: number;
  goal: number;
  /** Empty where the sample has no text. */
  passages: DraftPassage[];
};

export const DRAFTS: Draft[] = [
  {
    id: "sn7.2",
    title: "The Gift Nobody Took",
    line: "A man screams insults at the Buddha, who won't take them.",
    paliName: "Akkosa Sutta",
    reference: "SN 7.2",
    about: "angry anger insult someone shouting abuse",
    category: "Working with your mind",
    tags: ["anger", "patience", "speech"],
    raised: 42,
    goal: 150,
    passages: [
      {
        en: "The Buddha was staying in the Bamboo Grove near Rajagaha. A man called Bhāradvāja heard that someone from his own clan had left home to follow him. He was furious. He went to the Buddha and screamed insults in his face.",
        sujato:
          "Angry and displeased he went to the Buddha and abused and insulted him with rude, harsh words.",
        pali: "upasaṅkamitvā bhagavantaṁ asabbhāhi pharusāhi vācāhi akkosati paribhāsati",
      },
      {
        en: "The Buddha let him finish. Then he asked, “Do friends and family ever come to visit you?”",
        sujato: "Do friends and colleagues, relatives and kin, and guests still come to visit you?",
        pali: "api nu kho te āgacchanti mittāmaccā ñātisālohitā atithiyo",
      },
      {
        en: "“Sometimes.” “Do you offer them food?” “Sometimes.” “And if they don't take it, whose is it?” “Then it's still mine.”",
        sujato:
          "But if they don’t accept it, brahmin, who does it belong to? In that case it still belongs to me.",
        pali: "Sace kho pana te, brāhmaṇa, nappaṭiggaṇhanti, kassa taṁ hoti",
      },
      {
        en: "“It's the same here. You're insulting someone who isn't insulting you. I don't accept it. So it's still yours.”",
        sujato:
          "When you abuse, harass, and attack us who do not abuse, harass, and attack, we don’t accept it. It still belongs to you, brahmin.",
        pali: "taṁ te mayaṁ nappaṭiggaṇhāma. Tavevetaṁ, brāhmaṇa, hoti",
      },
      {
        en: "“Getting angry back at an angry person only makes things worse for you. Don't, and you win a battle that's hard to win.”",
        sujato:
          "When you get angry at an angry person you just make things worse for yourself. When you don’t get angry at an angry person you win a battle hard to win.",
        pali: "Tasseva tena pāpiyo, yo kuddhaṁ paṭikujjhati; Kuddhaṁ appaṭikujjhanto, saṅgāmaṁ jeti dujjayaṁ",
      },
    ],
  },
  {
    id: "an7.64",
    title: "Irritable",
    line: "Seven ways anger does your enemy a favour.",
    paliName: "Kodhana Sutta",
    reference: "AN 7.64",
    about: "angry anger someone enemy",
    category: "Working with your mind",
    tags: ["anger", "conflict"],
    raised: 0,
    goal: 150,
    passages: [],
  },
  {
    id: "mn21",
    title: "The Simile of the Saw",
    line: "Staying kind, whatever people say or do.",
    paliName: "Kakacūpama Sutta",
    reference: "MN 21",
    about: "angry anger someone insult patience",
    category: "Working with your mind",
    tags: ["anger", "patience", "kindness"],
    raised: 15,
    goal: 400,
    passages: [],
  },
];

export const getDraft = (id: string | undefined) => DRAFTS.find((d) => d.id === id);

export type Found = { key: string; title: string; line: string; reference: string; about: string };

/** The fourteen we have already translated and checked, for the same search. */
const OURS: Found[] = [
  ...getSuttasInOrder("en").map((t) => ({
    key: t.slug,
    title: t.title,
    line: t.teaser,
    reference: PALI_SOURCE[t.slug].ref,
    about: { "fire-sermon": "angry anger", "loving-kindness": "angry anger someone kind" }[t.slug as string] ?? "",
  })),
  ...MORE_SUTTAS.map((slug) => {
    const m = getMoreSutta(slug);
    return { key: slug, title: m.title, line: m.teaser, reference: m.reference, about: "" };
  }),
];

const SMALL = new Set(["the", "and", "you", "your", "how", "what", "with", "for", "about", "not", "are", "someone"]);

/** Stands in for the real search: any word in common will do. */
export function findSuttas(query: string): { ours: Found[]; drafts: Draft[] } {
  const words = (query.toLowerCase().match(/[\p{L}\p{N}.]+/gu) ?? []).filter(
    (w) => w.length > 2 && !SMALL.has(w),
  );
  const hit = (f: Omit<Found, "key">, topics?: Topics) => {
    if (words.length === 0) return query.trim() === "";
    const text = `${f.title} ${f.line} ${f.reference} ${f.about} ${topics?.tags.join(" ")}`.toLowerCase();
    return words.some((w) => text.includes(w));
  };
  return { ours: OURS.filter((f) => hit(f, topicsOf(f.key))), drafts: DRAFTS.filter((d) => hit(d, d)) };
}
