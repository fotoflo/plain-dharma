// Checks every daily reading can still be cut out of its talk, word for word.
// Run: pnpm check-readings   (--print shows each one as the app will)
import { readFileSync } from "node:fs";
import { isSuttaSlug, type Locale } from "../packages/content/index";
import { cutReading, READINGS } from "../packages/content/readings";

const print = process.argv.includes("--print");
const problems: string[] = [];

const body = (locale: Locale, slug: string) =>
  readFileSync(
    `packages/content/${isSuttaSlug(slug) ? locale : `more/${locale}`}/${slug}.mdx`,
    "utf8",
  )
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/[^\S\r\n]*\{\/\*\s*pause(?::\s*[\d.]+)?\s*\*\/\}[^\S\r\n]*/gi, " ");

const letters = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "");
const count = (s: string, c: string) => s.split(c).length - 1;

for (const locale of ["en", "zh"] as const) {
  const list = READINGS.filter((r) => r[locale]);
  list.forEach((r, i) => {
    const say = (what: string) => problems.push(`${locale} ${r.id}: ${what}`);
    const text = body(locale, r.slug);
    const cut = cutReading(r, locale, text);
    if (!cut) return say("not found in the talk");
    if (!letters(text).includes(letters(cut.markdown))) say("the words differ from the talk");
    if (count(letters(text), letters(r[locale]![0])) !== 1) say("more than one paragraph starts this way");
    if (r.speech && (count(cut.markdown, '"') % 2 || count(cut.markdown, "「") !== count(cut.markdown, "」")))
      say("a quote mark has no partner");
    const length = locale === "en" ? cut.markdown.split(/\s+/).length : letters(cut.markdown).length;
    if (length > (locale === "en" ? 360 : 700)) say(`too long for one day (${length})`);
    if (list[(i + 1) % list.length].slug === r.slug) say("the next day's reading is from the same talk");
    if (print) console.log(`\n── ${locale} ${i + 1} ${r.id} · ${r.slug}#${cut.sectionId} · ${length}\n${cut.markdown}`);
  });
  console.log(`${locale}: ${list.length} readings`);
}
if (new Set(READINGS.map((r) => r.id)).size !== READINGS.length) problems.push("two readings share an id");

for (const p of problems) console.log(`✗ ${p}`);
console.log(problems.length ? `${problems.length} problem(s)` : "✓ every reading matches its talk");
process.exit(problems.length ? 1 : 0);
