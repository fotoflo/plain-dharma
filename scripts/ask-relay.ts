/**
 * For testing: answers Alex's own questions from the app with Claude Code signed in on this
 * computer, when Alex picks Claude there. Only Alex's signed-in account can put a question in
 * the table (supabase/functions/_shared/relay.ts). It fetches; nothing connects to it.
 *
 *   node --env-file=.env.local scripts/ask-relay.ts
 */
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { promisify } from "node:util";

type Job = { model: string; effort: string; system: string; schema: object; prompt: string };

const URL = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.SUPABASE_SECRET_KEY!;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const log = (text: string) => console.log(new Date().toISOString(), text);

// Claude gets neither the Supabase key nor an API key: only the subscription.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^ANTHROPIC_|SUPABASE/.test(k)));

async function db(path: string, method: string, body: unknown) {
  const res = await fetch(`${URL}/rest/v1/${path}`, {
    method,
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`${path.split("?")[0]} ${res.status}`);
  return res;
}

async function answer(job: Job): Promise<{ output: unknown; usage?: unknown } | { error: "limit" | "failed" }> {
  const run = promisify(execFile)(
    process.env.CLAUDE ?? "claude",
    [
      "-p", "--safe-mode", "--tools", "", "--strict-mcp-config", "--no-session-persistence",
      "--model", job.model, "--effort", job.effort, "--output-format", "json",
      "--json-schema", JSON.stringify(job.schema), "--system-prompt", job.system,
    ],
    { env: env as NodeJS.ProcessEnv, cwd: tmpdir(), maxBuffer: 1e8, timeout: 70_000 },
  );
  run.child.stdin!.on("error", () => {});
  run.child.stdin!.end(job.prompt);
  const stdout: string = await run.then((r) => r.stdout, (e) => String(e.stdout ?? ""));
  let r: { is_error?: boolean; result?: string; structured_output?: unknown; usage?: unknown } = {};
  try { r = JSON.parse(stdout); } catch { /* no usable reply */ }
  if (!r.is_error && r.structured_output) return { output: r.structured_output, usage: r.usage };
  log(`no answer: ${String(r.result ?? "no reply").slice(0, 150)}`);
  return { error: /limit/i.test(r.result ?? "") && !/login|authenticate/i.test(r.result ?? "") ? "limit" : "failed" };
}

async function handle(id: string, job: Job) {
  const start = Date.now();
  const result = await answer(job);
  await db(`ask_relay?id=eq.${id}`, "PATCH", { result });
  log(`${"error" in result ? result.error : "answered"} in ${Math.round((Date.now() - start) / 1000)}s`); // never the question
}

log("waiting for questions");
let down = false;
for (;;) {
  try {
    const [next] = await (await db("rpc/relay_take", "POST", {})).json();
    if (down) log("connected again");
    down = false;
    if (next) handle(next.id, next.job).catch((e) => log(e.message));
  } catch (e) {
    if (!down) log(`can't reach Supabase: ${(e as Error).message}`);
    down = true;
  }
  await sleep(down ? 15_000 : 3_000);
}
