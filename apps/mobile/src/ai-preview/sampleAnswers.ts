/** SAMPLE DATA for "Ask about this talk" (see flag.ts). Nothing here came from Claude live. */

import type { TalkSlug } from "@/content/talk";

export type Answer = {
  question: string;
  answer: string;
  /**
   * Passages in this talk. `find` is a run of the talk's own words, enough to
   * locate the paragraph. No apostrophes: the page sets curly ones.
   */
  passages: { quote: string; find: string }[];
  /** When the talk has no answer: another talk that says more. */
  readNext?: TalkSlug;
};

const ANSWERS: Partial<Record<TalkSlug, Answer[]>> = {
  "first-talk": [
    {
      question: "Is he saying life is only suffering?",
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
      answer:
        "This talk doesn't say. It only names “earning a living that does no harm” as one of eight things to get right. Another talk says more about work.",
      passages: [],
      readNext: "trades",
    },
  ],
};

export const hasSampleAnswers = (slug: TalkSlug) => ANSWERS[slug] != null;
export const sampleAnswers = (slug: TalkSlug): Answer[] => ANSWERS[slug] ?? [];

/** The sample has no model behind it, so a typed question gets the plain "no answer". */
export function sampleReply(slug: TalkSlug, question: string): Answer {
  return (
    sampleAnswers(slug).find((a) => a.question.toLowerCase() === question.toLowerCase()) ?? {
      question,
      answer: "This talk doesn't say.",
      passages: [],
    }
  );
}
