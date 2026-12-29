/**
 * When Ask may show a donation card: once a day from the reader's third answer that day,
 * and wherever the day's questions are used up. Never on a day when the reader's words sound
 * like a hard time or a reply told them to get help. Kept in this browser only.
 */

import { mayBeInDanger } from "../../supabase/functions/_shared/help";
import { saved } from "./saved";

const FROM = 3;

/** `seen`: no more card between questions today. `quiet`: no card at all today. */
type Today = { day: string; answers: number; seen: boolean; quiet: boolean };

const store = saved<Today>("pd-ask-today", (raw) => {
  const t = raw as Today | null;
  return typeof t?.day === "string" && typeof t.answers === "number" ? t : null;
});

/** The reader's own day. */
const date = () => new Date().toLocaleDateString("sv");
const today = (t: Today | null): Today =>
  t?.day === date() ? t : { day: date(), answers: 0, seen: false, quiet: false };

// Wide on purpose: a false match only means that nobody is asked for money.
const HARD = new RegExp(
  "\\b(?:" +
    [
      "depress\\w*", "anxi\\w*", "panic\\w*", "griev\\w*", "grief", "mourn\\w*", "bereave\\w*", "miscarr\\w*", "stillb\\w*",
      "die[ds]?", "dying", "dead", "death", "passed away", "funeral", "los(?:t|ing) (?:my|our|a|him|her|them|everything|hope)",
      "cancer", "terminal\\w*", "sick\\w*", "ill(?:ness)?", "disease", "hospital", "diagnos\\w*", "pain\\w*", "hurt\\w*",
      "lonel\\w*", "alone", "hopeless\\w*", "worthless\\w*", "despair\\w*", "desperat\\w*", "miserabl\\w*", "sad(?:ness)?", "cry(?:ing)?",
      "scared", "afraid", "terrif\\w*", "hate myself", "ashamed", "guilt\\w*", "can'?t (?:cope|sleep|stop|take|bear|do this)", "give up", "giving up",
      "heartbr\\w*", "divorc\\w*", "br(?:eak|oke) up", "left me", "cheated", "abus\\w*", "violen\\w*", "trauma\\w*", "assault\\w*",
      "addict\\w*", "relaps\\w*", "alcoholi\\w*", "debts?", "evict\\w*", "homeless\\w*", "unemployed", "fired", "bankrupt\\w*", "can'?t (?:afford|pay)", "no money",
    ].join("|") +
    ")\\b",
  "i",
);

// Accents and other alphabets, because English words can't judge another language.
const NOT_ENGLISH = /(?=[^\x00-\x7f])\p{L}/u;

export const soundsHard = (question: string): boolean =>
  mayBeInDanger(question) || NOT_ENGLISH.test(question) || HARD.test(question.replace(/[‘’]/g, "'"));

const PLEA = /findahelpline|crisis|emergency|help ?line|hot ?line/i;
// A reply that isn't an answer may be a plea in the AI's own words.
const MAYBE_PLEA = /\b(?:danger|safe|harm\w*|hurt\w*|doctor|therap\w*|counsel\w*|professional|support|trust|reach out|call|alone|police)\b/i;

const change = (part: Partial<Today>) => store.set({ ...today(store.get()), ...part });

export const cardSeen = () => change({ seen: true });
export const noCardToday = () => change({ quiet: true });

export function noteReply({ answered, answer }: { answered: boolean; answer: string }) {
  if (PLEA.test(answer) || (!answered && MAYBE_PLEA.test(answer))) noCardToday();
  else if (answered) change({ answers: today(store.get()).answers + 1 });
  else cardSeen(); // no answer is no moment to ask for thanks
}

/** Which cards today still allows. */
export function useCards(): { afterAnswer: boolean; atStop: boolean } {
  const t = today(store.use());
  return { afterAnswer: !t.quiet && !t.seen && t.answers >= FROM, atStop: !t.quiet };
}
