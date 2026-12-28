/**
 * When Ask may show its donation card: once a day, from the reader's third answer that
 * day, and never in a conversation that sounds like a hard time. Kept in this browser only.
 */

import { mayBeInDanger } from "../../supabase/functions/_shared/help";
import { saved } from "./saved";

const FROM = 3;

/** `done` once there is no more to show today. It doesn't say why. */
type Today = { day: string; answers: number; done: boolean };

const store = saved<Today>("pd-ask-today", (raw) => {
  const t = raw as Today | null;
  return typeof t?.day === "string" && typeof t.answers === "number" ? t : null;
});

/** The reader's own day. */
const date = () => new Date().toLocaleDateString("sv");
const today = (t: Today | null): Today =>
  t?.day === date() ? t : { day: date(), answers: 0, done: false };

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

/** No card for the rest of the day. */
export const doneForToday = () => store.set({ ...today(store.get()), done: true });

export const countAnswer = () => {
  const t = today(store.get());
  store.set({ ...t, answers: t.answers + 1 });
};

export const useCardDue = (): boolean => {
  const t = today(store.use());
  return !t.done && t.answers >= FROM;
};
