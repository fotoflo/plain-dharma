// Checks the narration script against the published audio manifests, and the
// take rules against small made-up recordings.
// Run: pnpm check-narration
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SUTTAS } from "../packages/content/index";
import {
  addRecording,
  allParagraphs,
  buildNarrationScript,
  chooseTake,
  chosenTake,
  emptyProject,
  progress,
  submissionOf,
  takesFor,
} from "../packages/content/narration";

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

const script = buildNarrationScript("en", "first-talk", body("en", "first-talk"));
const [a, b, c] = allParagraphs(script);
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
console.log("✓ section ids match every manifest; take rules hold");
