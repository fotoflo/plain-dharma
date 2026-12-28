/**
 * Tries the Ask tab's answers without an API key: the live search, the function's own
 * prompt and checks, and Claude Code signed in on this computer. For development only;
 * readers' questions go through supabase/functions/ask with an API key.
 *
 *   node scripts/try-ask.ts "How do I stop being angry?" …
 *   node scripts/try-ask.ts --chat "How do I stop being angry?" "What about at work?" …
 *
 * With --chat, each question follows the ones before it.
 */
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { promisify } from "node:util";

import { checked, mix, type Passage, prompt, SCHEMA, searches, SYSTEM, toShow, type Turn } from "../supabase/functions/_shared/answer.ts";

const SEARCH = "https://ffoiltrarbdbibmymlqm.supabase.co/functions/v1/sutta-search";

// The subscription, never a key from the environment.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("ANTHROPIC_")));

async function search(question: string): Promise<Passage[]> {
  const res = await fetch(SEARCH, { method: "POST", body: JSON.stringify({ question }) });
  return (await res.json()).passages;
}

async function one(question: string, earlier: Turn[] = []): Promise<string> {
  const [first, second] = await Promise.all(searches(question, earlier).map(search));
  const shown = toShow(second ? mix(first, second) : first);
  const run = promisify(execFile)(
    "claude",
    [
      "-p", "--safe-mode", "--tools", "", "--strict-mcp-config", "--no-session-persistence",
      "--model", "claude-opus-5-6", "--effort", "low", "--output-format", "json",
      "--json-schema", JSON.stringify(SCHEMA), "--system-prompt", SYSTEM,
    ],
    { env: env as NodeJS.ProcessEnv, cwd: tmpdir(), maxBuffer: 1e8, timeout: 100_000 },
  );
  run.child.stdin!.end(prompt(question, shown, earlier));
  const r = JSON.parse((await run).stdout);
  const a = checked(r.structured_output, shown);
  const dropped = (r.structured_output?.passages?.length ?? 0) - a.passages.length;
  console.log(
    [
      `\n## ${question}`,
      `${a.answered ? "" : "[not answered] "}${a.answer}`,
      ...a.passages.map((p) => `- "${p.quote}" ${p.title} (${p.uid}, ${p.source}) ${p.talk ?? p.link}`),
      `  shown: ${shown.map((p) => p.uid).join(" ")}; quotes dropped: ${dropped}; $${r.total_cost_usd?.toFixed(3)}, ` +
        `${prompt(question, shown, earlier).length} characters in, ${r.usage?.output_tokens} tokens out`,
    ].join("\n"),
  );
  return a.answer;
}

const questions = process.argv.slice(2);
if (questions[0] === "--chat") {
  const earlier: Turn[] = [];
  for (const question of questions.splice(0).slice(1)) {
    earlier.push({ question, answer: await one(question, earlier) });
  }
}
const worker = async () => {
  while (questions.length) {
    const q = questions.shift()!;
    await one(q).catch((e) => console.log(`\n## ${q}\nFAILED ${String(e.message).slice(-300)} ${String(e.stdout ?? "").slice(0, 300)}`));
  }
};
await Promise.all([worker(), worker(), worker()]);
