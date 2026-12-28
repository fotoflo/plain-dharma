/** SAMPLE DATA for the Ask tab and "Ask about this talk" (see flag.ts). Nothing here came from Claude live. */

import type { TalkSlug } from "@/content/talk";

/**
 * `find` is a run of the talk's own words, enough to locate the paragraph. No
 * apostrophes: the page sets curly ones. `talk` is set when the answer draws on
 * more than one.
 */
export type AnswerPassage = { quote: string; find: string; talk?: TalkSlug };

export type Answer = {
  question: string;
  answer: string;
  passages: AnswerPassage[];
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

/** For the Ask tab, which answers from all fourteen talks. */
export const ACROSS_TALKS: Answer[] = [
  {
    question: "How do I stop being angry?",
    answer:
      "Turn your mind to something good. If the anger comes back, look at the harm it does. Wishing everyone well works on it from the other side.",
    passages: [
      {
        quote: "“Turn your mind to something else, something good. Then the bad thoughts fade…”",
        find: "Turn your mind to something else, something good",
        talk: "stop-bad-thoughts",
      },
      {
        quote: "“Don't let anger or resentment make you wish harm on another person.”",
        find: "anger or resentment make you wish harm on another person",
        talk: "loving-kindness",
      },
    ],
  },
  {
    question: "Which jobs should I stay out of?",
    answer: "He names five: selling weapons, living beings, meat, alcohol and drugs, and poison.",
    passages: [
      {
        quote: "“There are five kinds of business that my followers shouldn't be in.”",
        find: "There are five kinds of business that my followers",
        talk: "trades",
      },
    ],
  },
  {
    question: "Should I get married?",
    answer: "None of these talks say.",
    passages: [],
  },
];
