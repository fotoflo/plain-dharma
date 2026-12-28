// Answers a reader's question from the suttas: { question, reader?, engine? } in,
// { answered, answer, passages } out. `reader` is a random id the app makes and keeps.
// Questions are not stored or logged.
//
// The signed-in account ASK_RELAY_USER picks who answers: `engine` is "puku" (PUKU_API_KEY) or
// "claude", which is Claude Code on Alex's own computer (relay.ts) and never the paid API.
// Nobody else gets answers until ASK_OPEN is "everyone". Then Puku answers, or without its key
// the paid Claude API (ANTHROPIC_API_KEY). Optional: ASK_MODEL, PUKU_BASE_URL, and the daily limits ASK_PER_READER,
// ASK_PER_ADDRESS and ASK_PER_DAY (everyone together, which caps the cost).
// Callers have no account, so deploy without the JWT check:
//   supabase functions deploy ask --no-verify-jwt

import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";

import { checked, NO_ANSWER, prompt, SCHEMA, SYSTEM, toShow } from "../_shared/answer.ts";
import { findPassages, questionIn } from "../_shared/find.ts";
import { askPuku } from "../_shared/puku.ts";
import { isOwner, relay } from "../_shared/relay.ts";
import { admin, json, serve, sha256 } from "../_shared/server.ts";
import { record } from "../_shared/tokens.ts";
import { tokens } from "../_shared/usage.ts";

const EFFORT = "low";
const setting = (name: string, fallback: number) => {
  const n = Number(Deno.env.get(name) ?? fallback);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

serve(async (req) => {
  const { question, reader, engine } = await questionIn(req);
  if (!question) return json({ error: "Ask a question" }, 400);
  const pukuKey = Deno.env.get("PUKU_API_KEY");
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  // A saved key doesn't open Ask to readers: ASK_OPEN does. The relay is never open.
  const owner = await isOwner(req);
  const open = Deno.env.get("ASK_OPEN") === "everyone" && !!(pukuKey || apiKey);
  if (!open && !owner) return json({ error: "Ask isn't ready yet" }, 503);
  const relayed = owner && (engine === "claude" || !pukuKey);

  const shown = toShow(await findPassages(question));
  if (!shown.length) return json({ answered: false, answer: NO_ANSWER, passages: [] });

  const model = Deno.env.get("ASK_MODEL") ?? (pukuKey && !relayed ? "puku-ai-2.8" : "claude-opus-5-6");
  if (relayed) {
    const r = await relay({ model, effort: EFFORT, system: SYSTEM, schema: SCHEMA, prompt: prompt(question, shown) });
    const answer = "error" in r ? null : checked(r.output, shown);
    await record("claude on the Mac", model, tokens("error" in r ? null : r.usage), answer);
    return answer ? json(answer) : json({ ...r, limit: "relay" }, 429);
  }

  // Limits, but not on Alex's own questions. Hashed with a secret, and deleted after a day.
  const address = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const hash = (t: string) => sha256(`${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}|${t}`);
  const { data: verdict, error } = owner ? { data: "ok", error: null } : await admin().rpc("count_question", {
    reader: await hash(`reader ${reader || address}`),
    address: await hash(`address ${address}`),
    reader_max: setting("ASK_PER_READER", 10),
    address_max: setting("ASK_PER_ADDRESS", 40),
    total_max: setting("ASK_PER_DAY", 100),
  });
  if (error) throw error;
  if (verdict === "reader") return json({ error: "That's all your questions for today. Come back tomorrow.", limit: "reader" }, 429);
  if (verdict !== "ok") return json({ error: "Ask has answered all it can today. Come back tomorrow.", limit: "everyone" }, 429);

  if (pukuKey) {
    const baseUrl = Deno.env.get("PUKU_BASE_URL") ?? "https://api.sdk.puku.sh";
    const r = await askPuku({ apiKey: pukuKey, baseUrl, model }, question, shown);
    const answer = r.failure ? null : checked(r.output, shown);
    await record("puku", r.model, r.used, answer);
    if (!answer) throw new Error(`no usable answer from Puku: ${r.failure}`);
    return json(answer);
  }

  const client = new Anthropic({ apiKey: apiKey!, timeout: 60_000, maxRetries: 1 });
  const res = await client.beta.messages.create({
    model,
    max_tokens: 3000,
    // If the model declines, another one tries within the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: EFFORT, format: { type: "json_schema", schema: SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content: prompt(question, shown) }],
  });
  let text = "null"; // a refusal, or no text: not an answer
  if (res.stop_reason === "end_turn") for (const block of res.content) if (block.type === "text") text = block.text;
  const answer = ["end_turn", "refusal"].includes(res.stop_reason ?? "") ? checked(JSON.parse(text), shown) : null;
  await record("claude api", res.model, tokens(res.usage), answer);
  if (!answer) throw new Error(`no usable answer: ${res.stop_reason}`);
  return json(answer);
});
