// Checks every /quotes entry appears word for word in its sutta's English MDX,
// and has a Pāli source whose segments exist.
// Run: node --import tsx scripts/check-quotes.ts
import { readFileSync } from "node:fs";
import { QUOTES } from "../src/content/quotes";
import { QUOTE_SOURCES } from "../src/content/quote-sources";
import { isMoreSuttaSlug } from "../packages/content/more";

const norm = (s: string) =>
  s
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/[*_>#"“”]/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** The More talks are stored as a plain map of segment id to Pāli. */
function paliDoc(slug: string): { uid: string; order: string[]; pali: Record<string, string> } {
  if (!isMoreSuttaSlug(slug)) {
    return JSON.parse(readFileSync(`packages/content/canonical/${slug}.json`, "utf8"));
  }
  const pali = JSON.parse(readFileSync(`packages/content/more/pali/${slug}.json`, "utf8"));
  const order = Object.keys(pali);
  return { uid: order[0].split(":")[0], order, pali };
}

let bad = 0;
for (const q of QUOTES) {
  const dir = isMoreSuttaSlug(q.sutta) ? "more/en" : "en";
  const mdx = norm(readFileSync(`packages/content/${dir}/${q.sutta}.mdx`, "utf8"));
  if (!mdx.includes(norm(q.text))) {
    bad++;
    console.log(`✗ ${q.id} (${q.sutta}): not found verbatim`);
  }
}
for (const q of QUOTES) {
  const src = QUOTE_SOURCES[q.id];
  if (!src) { bad++; console.log(`✗ ${q.id}: no Pāli source`); continue; }
  const doc = paliDoc(q.sutta);
  const [a, b] = [src.from, src.to].map((n) => doc.order.indexOf(`${doc.uid}:${n}`));
  if (a < 0 || b < a) { bad++; console.log(`✗ ${q.id}: bad segments ${src.from}–${src.to}`); }
  const passage = doc.order.slice(a, b + 1).map((id: string) => doc.pali[id].replace(/<[^>]+>/g, "").trim()).join(" ");
  for (const piece of (src.card ?? "").split(" … ")) {
    if (!passage.includes(piece)) { bad++; console.log(`✗ ${q.id}: card Pāli not in the source: ${piece}`); }
  }
  if (!src.card && passage.length > 200) { bad++; console.log(`✗ ${q.id}: Pāli too long for the graphic, set card`); }
  if (src.fit !== "translation" && !src.note) { bad++; console.log(`✗ ${q.id}: ${src.fit} needs a note`); }
}
for (const id of Object.keys(QUOTE_SOURCES)) {
  if (!QUOTES.some((q) => q.id === id)) { bad++; console.log(`✗ ${id}: source for an unknown quote`); }
}
const ids = new Set(QUOTES.map((q) => q.id));
if (ids.size !== QUOTES.length) { bad++; console.log("✗ duplicate ids"); }
console.log(bad ? `${bad} problem(s)` : `✓ all ${QUOTES.length} quotes found verbatim, each with a Pāli source`);
process.exit(bad ? 1 : 0);
