import type { SuttaSlug } from "@plain-dharma/content";

/**
 * Small additions to the English talk pages for people arriving from a search.
 * Website only: they are not part of the talk, so the book, the audiobook and
 * the app don't carry them.
 *
 * `alsoCalled`: our pages write "Sutra" (house style), but people search for
 * these talks as "Sutta". The page shows both.
 * `meaning`: a short answer for people who search what a talk means.
 */
type SearchNotes = {
  alsoCalled?: string;
  meaning?: { heading: string; paragraphs: string[] };
};

export const SEARCH_NOTES: Partial<Record<SuttaSlug, SearchNotes>> = {
  "fire-sermon": {
    alsoCalled: "Adittapariyaya Sutta",
    meaning: {
      heading: "What the Fire Sermon means",
      paragraphs: [
        "The fire is wanting, anger and confusion. The Buddha says that everything we see, hear, smell, taste, touch and think is burning with them, and so is every feeling that follows.",
        "He chose fire because of who was listening: a thousand men who had spent their lives tending sacred fires. He doesn't tell them to fight the flames. He tells them to see the burning clearly. Then they stop reaching for it, the wanting cools, and they're free.",
        "T. S. Eliot named the third part of The Waste Land after this talk.",
      ],
    },
  },
  "loving-kindness": { alsoCalled: "Metta Sutta, or the Karaniya Metta Sutta" },
  mindfulness: { alsoCalled: "Satipatthana Sutta, or the Mindfulness Sutra" },
  "how-to-decide": { alsoCalled: "Kalama Sutta" },
};
