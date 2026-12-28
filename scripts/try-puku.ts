/**
 * Tries the Ask tab's answers through Puku: the live search, and the function's own prompt,
 * call and checks. The key is read from the environment and never printed.
 *
 *   node --env-file=$HOME/.config/puku/env scripts/try-puku.ts puku-ai-2.8 "How do I stop being angry?" …
 */
import { checked, toShow } from "../supabase/functions/_shared/answer.ts";
import { askPuku } from "../supabase/functions/_shared/puku.ts";

const SEARCH = "https://ffoiltrarbdbibmymlqm.supabase.co/functions/v1/sutta-search";
const apiKey = process.env.PUKU_API_KEY ?? process.env.PUKU_AI_API_KEY;
if (!apiKey) throw new Error("PUKU_API_KEY isn't set");
const baseUrl = process.env.PUKU_BASE_URL ?? "https://api.sdk.puku.sh";
const [model, ...questions] = process.argv.slice(2);

async function one(question: string) {
  const res = await fetch(SEARCH, { method: "POST", body: JSON.stringify({ question }) });
  const shown = toShow((await res.json()).passages);
  const start = Date.now();
  const r = await askPuku({ apiKey: apiKey!, baseUrl, model }, question, shown);
  if (r.failure) throw new Error(r.failure);
  const a = checked(r.output, shown);
  const listed = (r.output as { passages?: unknown[] } | null)?.passages?.length ?? 0;
  console.log(
    [
      `\n## ${question}`,
      `${a.answered ? "" : "[not answered] "}${a.answer}`,
      ...a.passages.map((p) => `- "${p.quote}" ${p.title} (${p.uid}, ${p.source}) ${p.talk ?? p.link}`),
      `  ${model}, ${((Date.now() - start) / 1000).toFixed(1)}s; quotes dropped: ${listed - a.passages.length}; ${r.used.in} tokens in, ${r.used.out} out`,
    ].join("\n"),
  );
}

const worker = async () => {
  while (questions.length) {
    const q = questions.shift()!;
    await one(q).catch((e) => console.log(`\n## ${q}\nFAILED ${e.message}`));
  }
};
await Promise.all([worker(), worker(), worker(), worker()]);
