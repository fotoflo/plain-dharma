/**
 * Where each /quotes entry comes from in the Pāli, by SuttaCentral segment.
 * The segments are in packages/content/canonical/<sutta>.json (more/pali/ for
 * the More talks), so the quote page can show the original lines. scripts/check-quotes.ts checks that every
 * quote has a source and that its segments exist.
 *
 * `fit` says how close the English is, and the page tells the reader:
 * - `translation`: a plain-English rendering of these lines
 * - `paraphrase`: the same point, put more freely
 * - `summary`: sums up a longer passage; no single line says it
 */
export type QuoteFit = "translation" | "paraphrase" | "summary";

export type QuoteSource = {
  /** First and last segment, the part after the colon: "2.1", "2.3". */
  from: string;
  to: string;
  fit: QuoteFit;
  /**
   * The Pāli printed small on the quote graphic: the few words that carry the
   * quote, copied from the segments ("…" between separate pieces). Left out,
   * the graphic prints the whole passage, so set it for anything long.
   */
  card?: string;
  /** What a careful reader should know. Required unless `fit` is translation. */
  note?: string;
};

export const QUOTE_SOURCES: Record<string, QuoteSource> = {
  // The Buddha's First Talk (SN 56.11)
  "two-dead-ends": { from: "2.1", to: "2.3", fit: "translation", card: "Dveme, bhikkhave, antā pabbajitena na sevitabbā." },
  suffering: { from: "4.2", to: "4.2", fit: "translation", card: "appiyehi sampayogo dukkho, piyehi vippayogo dukkho, yampicchaṁ na labhati tampi dukkhaṁ" },
  // The Second Talk (SN 22.59)
  grip: {
    from: "11.1",
    to: "11.2",
    fit: "paraphrase", card: "virāgā vimuccati",
    note: "The Pāli goes step by step: seeing clearly, you cool toward these things, the wanting fades, and with that you're free.",
  },
  body: {
    from: "2.4",
    to: "2.5",
    fit: "paraphrase", card: "rūpaṁ anattā, tasmā rūpaṁ ābādhāya saṁvattati",
    note: "The Pāli says the body “leads to affliction” and can't be told how to be. Getting sick, aging and falling apart spell that out.",
  },
  "if-the-body-were-you": { from: "2.2", to: "2.5", fit: "translation", card: "Rūpañca hidaṁ, bhikkhave, attā abhavissa, nayidaṁ rūpaṁ ābādhāya saṁvatteyya" },
  // The Fire Sermon (SN 35.28)
  "on-fire": { from: "1.6", to: "1.7", fit: "translation", card: "Rāgagginā, dosagginā, mohagginā ādittaṁ" },
  // On Loving-Kindness (Snp 1.8)
  everyone: { from: "3.3", to: "4.2", fit: "translation", card: "Sukhino va khemino hontu, Sabbasattā bhavantu sukhitattā." },
  mother: { from: "7.1", to: "7.4", fit: "translation" },
  "no-enemy": { from: "8.1", to: "8.4", fit: "translation" },
  "look-down": { from: "6.1", to: "6.2", fit: "translation" },
  simply: { from: "2.1", to: "2.2", fit: "translation" },
  gentle: { from: "1.4", to: "1.4", fit: "translation" },
  "divine-living": { from: "9.4", to: "9.4", fit: "translation" },
  // The Foundations of Mindfulness (MN 10)
  breathe: { from: "4.3", to: "4.3", fit: "translation" },
  "somewhere-quiet": { from: "4.2", to: "4.2", fit: "translation", card: "araññagato vā rukkhamūlagato vā suññāgāragato vā" },
  feelings: {
    from: "33.2",
    to: "33.3",
    fit: "paraphrase", card: "samudayavayadhammānupassī vā vedanāsu viharati … na ca kiñci loke upādiyati",
    note: "Seeing each feeling as it shows up and fades is in the Pāli. “You don't have to chase the good ones or shove away the bad ones” is our way of putting “not grasping at anything in the world”.",
  },
  "not-grasping": { from: "5.3", to: "5.3", fit: "translation", card: "anissito ca viharati, na ca kiñci loke upādiyati" },
  // How to Decide What to Believe (AN 3.65)
  "you-looked": {
    from: "41.3",
    to: "41.5",
    fit: "paraphrase", card: "mā samaṇo no garūti … attanāva jāneyyātha",
    note: "The Pāli says not to go by “the ascetic is our teacher”, but by what you know for yourselves.",
  },
  "even-me": {
    from: "4.1",
    to: "4.1",
    fit: "paraphrase", card: "mā samaṇo no garūti",
    note: "The last item in the Pāli list is “the ascetic is our teacher”. “Even if that teacher is me” is how we read it, since the Buddha was often called “the ascetic Gotama”.",
  },
  "worth-doubting": { from: "3.7", to: "3.8", fit: "translation", card: "Alañhi vo, kālāmā, kaṅkhituṁ alaṁ vicikicchituṁ." },
  "know-for-yourself": {
    from: "4.1",
    to: "4.2",
    fit: "paraphrase", card: "Yadā tumhe, kālāmā, attanāva jāneyyātha",
    note: "The Pāli lists ten things not to rely on, then says “when you know for yourselves”.",
  },
  "nothing-to-fear": {
    from: "43.2",
    to: "46.1",
    fit: "summary", card: "cattāro assāsā adhigatā honti",
    note: "This sums up the four reassurances the Buddha gives here. No single line in the Pāli says it.",
  },
  "either-way": {
    from: "43.2",
    to: "46.1",
    fit: "summary", card: "cattāro assāsā adhigatā honti",
    note: "This sums up the four reassurances the Buddha gives here. No single line in the Pāli says it.",
  },
  // Advice to Rāhula (MN 61)
  "not-even-as-a-joke": { from: "7.10", to: "7.10", fit: "translation", card: "hassāpi na musā bhaṇissāmī" },
  "look-before": {
    from: "9.1",
    to: "9.2",
    fit: "translation", card: "attabyābādhāyapi saṁvatteyya, parabyābādhāyapi saṁvatteyya, ubhayabyābādhāyapi saṁvatteyya",
    note: "These lines are about what you do with your body. The Buddha then says the same of words and thoughts.",
  },
  // Two Kinds of Thought (MN 19)
  "mind-leans": { from: "6.1", to: "6.1", fit: "translation", card: "tathā tathā nati hoti cetaso" },
  "away-from-peace": { from: "3.3", to: "3.4", fit: "translation", card: "paññānirodhiko vighātapakkhiko anibbānasaṁvattaniko" },
  "dont-put-it-off": { from: "27.2", to: "27.2", fit: "translation", card: "jhāyatha, bhikkhave, mā pamādattha; mā pacchā vippaṭisārino ahuvattha." },
  // How to Stop Bad Thoughts (MN 20)
  "something-good": {
    from: "3.1",
    to: "3.3",
    fit: "translation", card: "aññaṁ nimittaṁ manasi kātabbaṁ kusalūpasaṁhitaṁ",
    note: "This is the first of five ways the talk gives.",
  },
  "what-you-want-to-think": { from: "8.12", to: "8.12", fit: "translation" },
  // What It Means to See Clearly (SN 12.15)
  trapped: {
    from: "2.4",
    to: "2.5",
    fit: "translation", card: "Upayupādānābhinivesavinibandho khvāyaṁ, kaccāna, loko yebhuyyena.",
  },
  "in-the-middle": {
    from: "3.3",
    to: "3.6",
    fit: "paraphrase", card: "ubho ante anupagamma majjhena tathāgato dhammaṁ deseti",
    note: "The Pāli says “the Tathāgata”, the Buddha's name for himself, and then lists the causes one by one. “Suffering arises from causes, one leading to the next” sums up that list.",
  },
};

/** "SN 56.11:2.1–2.3" from "SN 56.11" and a source. */
export const sourceRef = (paliReference: string, s: QuoteSource) =>
  `${paliReference}:${s.from}${s.to === s.from ? "" : `–${s.to}`}`;

/** The original lines on SuttaCentral. `uid` is e.g. "sn56.11". */
export const sourceUrl = (uid: string, s: QuoteSource) =>
  `https://suttacentral.net/${uid}/en/sujato#${s.from}`;

