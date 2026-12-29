// The search model knows only English, and the suttas' English is Bhikkhu Sujato's.
// Before a question is embedded, this adds what its Pāli words mean, and his word for a
// few everyday ones. Used by the sutta-search function and by scripts/sutta-search.ts.

const MEANS: [RegExp, string][] = [
  [/^dukkh|^duhkh/, "suffering"], [/^anatta|^anatman/, "not-self"], [/^anicc|^anity/, "impermanence, impermanent"],
  [/^mett|^maitri/, "love, loving-kindness"], [/^karun/, "compassion"], [/^mudit/, "rejoicing"], [/^upekk/, "equanimity"],
  [/^kamm|^karma/, "deeds and their results"], [/^nibban|^nirvan/, "extinguishment, freedom from suffering"],
  [/^tanh/, "craving"], [/^upadan/, "grasping"], [/^sati$|^satipatth/, "mindfulness"], [/^samadhi/, "immersion"],
  [/^jhan|^dhyan/, "absorption"], [/^vipassan/, "discernment"], [/^samath/, "serenity"], [/^anapan/, "mindfulness of breathing"],
  [/^papanc/, "proliferation of perceptions"], [/^sankhar|^samskar/, "choices"], [/^vinnan/, "consciousness"],
  [/^vedan/, "feeling"], [/^khandh|^skandh/, "aggregates"], [/^paticc/, "dependent origination"], [/^avijj/, "ignorance"],
  [/^sunnat|^sunyat/, "emptiness"], [/^dhamma|^dharma/, "the teaching"], [/^sangh/, "the community"], [/^sila$/, "ethics"],
  [/^panna|^prajna/, "wisdom"], [/^dana$/, "giving"], [/^samsar/, "transmigration"], [/^bodhi$/, "awakening"],
  [/^grie[fv]|^bereave|^mourn/, "sorrow and lamentation when a loved one dies"], [/^money$|^spend/, "wealth"],
  [/^alcohol|^drunk|^booze/, "liquor and intoxicants"], [/^monks?$|^nuns?$/, "mendicants"], [/^meditat/, "meditation"],
];

/** Lower case without accents: "Anattā" → "anatta". */
export const fold = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

export function withMeanings(question: string): string {
  const found = new Set<string>();
  for (const word of fold(question).split(/[^a-z]+/)) {
    for (const [pattern, meaning] of MEANS) if (pattern.test(word)) found.add(meaning);
  }
  // "Wanting things", but not "wanting to help". Plain "want" is in too many other questions.
  if (/\bwanting\b(?!\s+to\b)/.test(fold(question))) found.add("craving, the origin of suffering");
  return found.size ? `${question} (${[...found].join("; ")})` : question;
}
