// Checks the narration script against the published audio manifests, and the
// take rules against small made-up recordings.
// Run: pnpm check-narration
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SUTTAS } from "../packages/content/index";
import { MORE_SUTTAS } from "../packages/content/more";
import {
  addRecording,
  allParagraphs,
  buildNarrationScript,
  buildTextScript,
  canNarrate,
  chooseTake,
  chosenTake,
  emptyProject,
  progress,
  readingOrder,
  submissionOf,
  takesFor,
} from "../packages/content/narration";
import { parseSubmission, TALKS } from "../supabase/functions/_shared/rules";

const body = (locale: string, slug: string) =>
  readFileSync(`packages/content/${locale}/${slug}.mdx`, "utf8")
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/[^\S\r\n]*\{\/\*\s*pause(?::\s*[\d.]+)?\s*\*\/\}[^\S\r\n]*/gi, " ")
    .trimStart();

for (const locale of ["en", "zh"] as const)
  for (const slug of SUTTAS) {
    const script = buildNarrationScript(locale, slug, body(locale, slug));
    const manifest = JSON.parse(
      readFileSync(`public/audio/${locale}/${slug}/manifest.json`, "utf8"),
    ) as { sections: { id: string }[] };
    assert.deepEqual(
      script.map((s) => s.id),
      manifest.sections.map((s) => s.id),
      `${locale}/${slug}: section ids differ from the audio manifest`,
    );
    const all = allParagraphs(script);
    assert.equal(new Set(all.map((p) => p.id)).size, all.length, "duplicate paragraph ids");
    for (const p of all) assert.ok(p.text && !/[*{}]|^#|^---/m.test(p.text), `markup in: ${p.text}`);
    console.log(`${locale}/${slug}: ${script.length} sections, ${all.length} paragraphs`);
  }

for (const slug of MORE_SUTTAS) {
  const script = buildNarrationScript("en", slug, body("more/en", slug));
  const all = allParagraphs(script);
  assert.equal(new Set(all.map((p) => p.id)).size, all.length, `${slug}: duplicate paragraph ids`);
  for (const p of all) assert.ok(p.text && !/[*{}[\]]|^#|^---/m.test(p.text), `markup in: ${p.text}`);
  assert.ok(canNarrate(all.map((p) => p.text)));
  console.log(`${slug}: ${script.length} sections, ${all.length} paragraphs`);
}

// A sutta without headings.
const long = Array.from({ length: 50 }, (_, i) => `${i} ${"word ".repeat(100)}`);
const text = buildTextScript("A Long One", long);
assert.deepEqual(text.map((s) => s.id), ["title", "opening", "part-2", "part-3", "part-4"]);
assert.deepEqual(allParagraphs(text).slice(1).map((p) => p.text), long, "nothing is lost");
assert.equal(allParagraphs(text).at(-1)?.id, "text/49");
assert.ok(canNarrate(long) && !canNarrate([...long, ...long, ...long]));

// The server takes every talk and every sutta, and nothing else.
assert.deepEqual([...TALKS].sort(), [...SUTTAS, ...MORE_SUTTAS].sort(), "TALKS in rules.ts is out of date");
const sending = (slug: string) =>
  parseSubmission({
    locale: "en",
    slug,
    release: "2026-12-25",
    contact: { name: "A", email: "a@example.com" },
    files: [{ name: "abcdef1.m4a", durationMs: 1, bytes: 1 }],
    takes: [{ paragraphId: "text/0", hash: "00000000", file: "abcdef1.m4a", startMs: 0, endMs: 1 }],
  });
for (const slug of ["trades", "sn7.21", "an1.1-10", "thag6.12"]) assert.ok(sending(slug), slug);
for (const slug of ["", "no-such-talk", "../mn1", "mn"]) assert.equal(sending(slug), null, slug);

const script = buildNarrationScript("en", "first-talk", body("en", "first-talk"));
const [a, b, c] = allParagraphs(script);
assert.deepEqual(
  script[0].paragraphs.map((x) => x.id),
  ["title/0", "title/name", "title/1"],
  "the subtitle keeps the id it was first recorded under",
);
assert.equal(b.text, "Dhammacakkappavattana Sutra");
const zhTitle = buildNarrationScript("zh", "first-talk", body("zh", "first-talk"))[0];
assert.equal(zhTitle.paragraphs[1].text, "转法轮经");
// Recorded before the name was added: both old takes count, and the name is next.
const old = addRecording(emptyProject("en", "first-talk"), { name: "0.m4a", durationMs: 9000, bytes: 1 }, [
  { paragraph: a, startMs: 0, endMs: 2000 },
  { paragraph: c, startMs: 2000, endMs: 5000 },
]);
assert.equal(progress(old, script).done, 2);
assert.equal(progress(old, script).next, 1);
const file = (name: string) => ({ name, durationMs: 9000, bytes: 1 });
let p = emptyProject("en", "first-talk");
p = addRecording(p, file("1.m4a"), [
  { paragraph: a, startMs: 0, endMs: 2000 },
  { paragraph: b, startMs: 2000, endMs: 5000 },
  { paragraph: c, startMs: 5000, endMs: 5100 }, // a slip
]);
assert.equal(progress(p, script).done, 2);
assert.equal(progress(p, script).next, 2);
p = addRecording(p, file("2.m4a"), [{ paragraph: b, startMs: 100, endMs: 3000 }]);
assert.equal(takesFor(p, b).length, 2);
assert.equal(chosenTake(p, b)?.file, "2.m4a", "a retake becomes the chosen take");
p = { ...p, submission: { id: "x", token: "y" }, sentAt: "now" };
p = chooseTake(p, takesFor(p, b)[0]);
assert.equal(chosenTake(p, b)?.file, "1.m4a");
assert.equal(p.sentAt, undefined, "changing a sent talk makes a new submission");
assert.deepEqual(submissionOf(p, script).files.map((f) => f.name), ["1.m4a"], "unused files stay behind");
assert.equal(chosenTake(p, { ...b, hash: "changed" }), undefined, "old wording does not count");

// Going back while recording: the same paragraph twice in one file.
let q = addRecording(emptyProject("en", "first-talk"), file("3.m4a"), [
  { paragraph: a, startMs: 0, endMs: 2000 },
  { paragraph: a, startMs: 4000, endMs: 6000 },
  { paragraph: b, startMs: 6000, endMs: 8000 },
]);
assert.equal(new Set(q.takes.map((t) => t.id)).size, 3, "every reading has its own id");
assert.equal(chosenTake(q, a)?.startMs, 4000, "the reading made after going back is chosen");
assert.equal(takesFor(q, a).length, 2, "the first reading is kept");
q = chooseTake(q, takesFor(q, a)[0]);
assert.equal(chosenTake(q, a)?.startMs, 0, "and can be chosen again");

// Carrying on: what is already read stays in reach behind the starting point.
const lines = allParagraphs(script).map((paragraph) => ({ paragraph }));
q = addRecording(q, file("4.m4a"), [{ paragraph: lines[3].paragraph, startMs: 0, endMs: 2000 }]);
const order = readingOrder(q, lines);
assert.equal(order.from, 2);
assert.equal(order.lines[1].paragraph.id, b.id, "one step back is the last paragraph read");
assert.equal(order.lines[order.from].paragraph.id, c.id);
assert.equal(order.lines[order.from + 1].paragraph.id, lines[4].paragraph.id, "later finished ones are skipped");
assert.equal(readingOrder(emptyProject("en", "first-talk"), lines).lines.length, lines.length);
console.log("✓ section ids match every manifest; take rules hold");
