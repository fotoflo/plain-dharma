/** SAMPLE DATA for "Ask about this talk" (see flag.ts). Nothing here came from Claude live. */

import type { TalkSlug } from "@/content/talk";

import type { Answer } from "./ask";

type Sample = Answer & { question: string };

const ANSWERS: Partial<Record<TalkSlug, Sample[]>> = {
  "first-talk": [
    {
      question: "Is he saying life is only suffering?",
      answered: true,
      answer:
        "No. Suffering is the first of four truths. He also says what causes it, that it ends, and how to get there.",
      passages: [
        {
          quote: "“How it ends. It's the complete fading-out of that very craving…”",
          find: "the complete fading-out of that very craving",
        },
        {
          quote: "“The way there. It's simply this same eightfold path…”",
          find: "simply this same eightfold path",
        },
      ],
    },
    {
      question: "What does he mean by craving?",
      answered: true,
      answer:
        "The restless wanting that keeps you searching for satisfaction. He names three kinds: wanting pleasure, wanting to keep existing, and wanting to stop existing.",
      passages: [
        {
          quote: "“It comes from craving — the restless wanting that keeps pulling you back for more…”",
          find: "the restless wanting that keeps pulling you back for more",
        },
      ],
    },
    {
      question: "Should I quit my job?",
      answered: false,
      answer:
        "This talk doesn't say. It only names “earning a living that does no harm” as one of eight things to get right. Another talk says more about work.",
      passages: [],
      readNext: "trades",
    },
  ],
};

export const hasSampleAnswers = (slug: TalkSlug) => ANSWERS[slug] != null;
export const sampleAnswers = (slug: TalkSlug): Sample[] => ANSWERS[slug] ?? [];
