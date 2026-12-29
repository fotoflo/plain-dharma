// Answers a reader's question from the suttas: { question, earlier?, about?, reader?, engine? } in,
// { answered, answer, passages } out. `earlier` is the conversation so far, kept by the app only. `reader` is a random id the app makes and keeps.
// `about` is the talk or sutta the reader has open: the answer then comes from that one only.
// Questions are not stored or logged. With a `ticket`, the answer may be kept for a reader who has left
// the app (_shared/waiting.ts).
//
// Puku answers (PUKU_API_KEY). The signed-in account ASK_RELAY_USER can pick "claude" as the
// `engine` instead, which is Claude Code on Alex's own computer (relay.ts). Nobody else's
// question can go there, and nothing here calls the paid Claude API.
// Only that account gets answers until ASK_OPEN is "everyone". Optional: ASK_MODEL,
// PUKU_BASE_URL, and the daily limits ASK_PER_READER, ASK_PER_ADDRESS and ASK_PER_DAY
// (everyone together).
// Callers have no account, so deploy without the JWT check:
//   supabase functions deploy ask --no-verify-jwt

import { type Answer, checked, NO_ANSWER, prompt, SCHEMA, SYSTEM } from "../_shared/answer.ts";
import { passagesFor, questionIn } from "../_shared/find.ts";
import { help, mayBeInDanger, wasInDanger } from "../_shared/help.ts";
import { askPuku } from "../_shared/puku.ts";
import { isOwner, relay } from "../_shared/relay.ts";
import { admin, json, serve, sha256 } from "../_shared/server.ts";
import { record } from "../_shared/tokens.ts";
import { tokens } from "../_shared/usage.ts";
import { keepFor } from "../_shared/waiting.ts";

declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

const setting = (name: string, fallback: number) => {
  const n = Number(Deno.env.get(name) ?? fallback);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

serve(async (req) => {
  const asked = await questionIn(req);
  const reply = answer(req, asked).catch((err) => {
    console.error(err);
    return json({ error: "Something went wrong" }, 500);
  });
  // Carries on when the reader's phone has hung up.
  const { ticket } = asked;
  if (ticket) EdgeRuntime.waitUntil(reply.then((r) => keepFor(ticket, r.clone())));
  return await reply;
});

async function answer(req: Request, asked: Awaited<ReturnType<typeof questionIn>>): Promise<Response> {
  const { question, earlier, reader, engine, about: sutta } = asked;
  if (!question) return json({ error: "Ask a question" }, 400);
  const pukuKey = Deno.env.get("PUKU_API_KEY");
  // A saved key doesn't open Ask to readers: ASK_OPEN does. The relay is never open.
  const owner = await isOwner(req);
  const open = Deno.env.get("ASK_OPEN") === "everyone" && !!pukuKey;
  if (!open && !owner) return json({ error: "Ask isn't ready yet" }, 503);
  // For the rest of a conversation where the reader was told to get help, that is the only reply.
  if (wasInDanger(earlier)) return json(help(question));
  // Someone may have said it a few questions ago.
  const danger = mayBeInDanger([...earlier.map((t) => t.question), question].join("\n"));
  /** Instead of an answer. Nobody in danger is told to come back tomorrow. */
  const without = (body: Record<string, string>, status: number) => danger ? json(help(question)) : json(body, status);
  // The AI declined, or nothing it quoted was real: that isn't an answer either.
  const send = (a: Answer) => json(a.answer === NO_ANSWER && danger ? help(question) : a);

  const { shown, about } = await passagesFor(question, earlier, sutta);
  if (!shown.length) return send({ answered: false, answer: NO_ANSWER, passages: [] });

  if (owner && (engine === "claude" || !pukuKey)) {
    const model = "claude-opus-5-6";
    const r = await relay({ model, effort: "low", system: SYSTEM, schema: SCHEMA, prompt: prompt(question, shown, earlier, danger, about) });
    const written = "error" in r ? null : checked(r.output, shown);
    await record("claude on the Mac", model, tokens("error" in r ? null : r.usage), written);
    return written ? send(written) : without({ error: "error" in r ? r.error : "That didn't work. Try again.", limit: "relay" }, 429);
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
  if (verdict === "reader") return without({ error: "That's all your questions for today. Come back tomorrow.", limit: "reader" }, 429);
  if (verdict !== "ok") return without({ error: "Ask has answered all it can today. Come back tomorrow.", limit: "everyone" }, 429);

  const r = await askPuku(
    {
      apiKey: pukuKey!, // or the owner was sent to the relay, and nobody else gets this far
      baseUrl: Deno.env.get("PUKU_BASE_URL") ?? "https://api.sdk.puku.sh",
      model: Deno.env.get("ASK_MODEL") ?? "puku-ai-2.8",
    },
    question,
    shown,
    earlier,
    danger,
    about,
  );
  const written = r.failure ? null : checked(r.output, shown);
  await record("puku", r.model, r.used, written);
  if (written) return send(written);
  console.error("no usable answer from Puku:", r.failure);
  return without({ error: "Something went wrong" }, 500);
}
