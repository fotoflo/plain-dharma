// Answers a reader's question from the suttas: { question, reader? } in,
// { answered, answer, passages } out. `reader` is a random id the app makes and keeps.
// Questions are not stored or logged.
//
// Needs the function secret ANTHROPIC_API_KEY. Optional: ASK_MODEL, and the daily limits
// ASK_PER_READER, ASK_PER_ADDRESS and ASK_PER_DAY (everyone together, which caps the cost).
// Callers have no account, so deploy without the JWT check:
//   supabase functions deploy ask --no-verify-jwt

import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";

import { checked, NO_ANSWER, prompt, SCHEMA, SYSTEM, toShow } from "../_shared/answer.ts";
import { findPassages, questionIn } from "../_shared/find.ts";
import { mayRelay, relay } from "../_shared/relay.ts";
import { admin, json, serve, sha256 } from "../_shared/server.ts";

const EFFORT = "low";
const setting = (name: string, fallback: number) => {
  const n = Number(Deno.env.get(name) ?? fallback);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

serve(async (req) => {
  const { question, reader } = await questionIn(req);
  if (!question) return json({ error: "Ask a question" }, 400);
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  const relayed = !apiKey && await mayRelay(req); // temporary, see relay.ts
  if (!apiKey && !relayed) return json({ error: "Ask isn't ready yet" }, 503);

  const shown = toShow(await findPassages(question));
  if (!shown.length) return json({ answered: false, answer: NO_ANSWER, passages: [] });

  const model = Deno.env.get("ASK_MODEL") ?? "claude-opus-5-6";
  if (relayed) {
    const r = await relay({ model, effort: EFFORT, system: SYSTEM, schema: SCHEMA, prompt: prompt(question, shown) });
    return "error" in r ? json({ ...r, limit: "relay" }, 429) : json(checked(r.output, shown));
  }

  // Hashed with a secret, and deleted after a day.
  const address = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const hash = (t: string) => sha256(`${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}|${t}`);
  const { data: verdict, error } = await admin().rpc("count_question", {
    reader: await hash(`reader ${reader || address}`),
    address: await hash(`address ${address}`),
    reader_max: setting("ASK_PER_READER", 10),
    address_max: setting("ASK_PER_ADDRESS", 40),
    total_max: setting("ASK_PER_DAY", 100),
  });
  if (error) throw error;
  if (verdict === "reader") return json({ error: "That's all your questions for today. Come back tomorrow.", limit: "reader" }, 429);
  if (verdict !== "ok") return json({ error: "Ask has answered all it can today. Come back tomorrow.", limit: "everyone" }, 429);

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
  console.log(JSON.stringify({ stop: res.stop_reason, model: res.model, in: res.usage.input_tokens, out: res.usage.output_tokens }));
  if (res.stop_reason === "refusal") return json({ answered: false, answer: NO_ANSWER, passages: [] });
  if (res.stop_reason !== "end_turn") throw new Error(`no usable answer: ${res.stop_reason}`);
  let text = "";
  for (const block of res.content) if (block.type === "text") text = block.text;
  return json(checked(JSON.parse(text), shown));
});
