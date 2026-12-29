// Answers a reader's question from the suttas: { question, earlier?, reader?, engine? } in,
// { answered, answer, passages, calm } out. `earlier` is the conversation so far, kept by the app only. `reader` is a random id the app makes and keeps.
// Never logged. Kept for up to 14 days, without who asked, once ASK_KEEP_CHATS is "yes" (chats.ts).
//
// Puku answers (PUKU_API_KEY). The signed-in account ASK_RELAY_USER can pick "claude" as the
// `engine` instead, which is Claude Code on Alex's own computer (relay.ts). Nobody else's
// question can go there, and nothing here calls the paid Claude API.
// Only that account gets answers until ASK_OPEN is "everyone". Optional: ASK_MODEL,
// PUKU_BASE_URL, and the daily limits ASK_PER_READER, ASK_PER_ADDRESS and ASK_PER_DAY
// (everyone together).
//
// `pass` is a Supporter's subscription, signed by Apple: no daily stop (supporter.ts). `gentle`
// means the app saw a sign of distress in the last days. Whoever may be having a hard time isn't
// stopped either, and `calm` is then false, so the app shows them no price (purchases.md).
// Callers have no account, so deploy without the JWT check:
//   supabase functions deploy ask --no-verify-jwt

import { type Answer, checked, NO_ANSWER, prompt, SCHEMA, SYSTEM, toShow } from "../_shared/answer.ts";
import { keep } from "../_shared/chats.ts";
import { findPassages, questionIn } from "../_shared/find.ts";
import { help, isPlea, mayBeInDanger, mayBeStruggling, wasInDanger } from "../_shared/help.ts";
import { PRODUCTS } from "../_shared/products.ts";
import { askPuku } from "../_shared/puku.ts";
import { environments } from "../_shared/purchases.ts";
import { isOwner, relay } from "../_shared/relay.ts";
import { admin, json, serve, sha256 } from "../_shared/server.ts";
import { isSupporter } from "../_shared/supporter.ts";
import { record } from "../_shared/tokens.ts";
import { tokens } from "../_shared/usage.ts";

const setting = (name: string, fallback: number) => {
  const n = Number(Deno.env.get(name) ?? fallback);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};

serve(async (req) => {
  const { question, earlier, reader, engine, pass, gentle } = await questionIn(req);
  if (!question) return json({ error: "Ask a question" }, 400);
  const pukuKey = Deno.env.get("PUKU_API_KEY");
  // A saved key doesn't open Ask to readers: ASK_OPEN does. The relay is never open.
  const owner = await isOwner(req);
  const open = Deno.env.get("ASK_OPEN") === "everyone" && !!pukuKey;
  if (!open && !owner) return json({ error: "Ask isn't ready yet" }, 503);
  // For the rest of a conversation where the reader was told to get help, that is the only reply.
  if (wasInDanger(earlier)) return json({ ...help(question), calm: false });
  // Someone may have said it a few questions ago.
  const words = [...earlier.map((t) => t.question), question].join("\n");
  const danger = mayBeInDanger(words);
  const struggling = mayBeStruggling(words);
  const reply = (a: Answer) => json({ ...a, calm: !struggling && !isPlea(a.answer) });
  /** Instead of an answer. Nobody in danger is told to come back tomorrow. */
  const without = (body: Record<string, string>, status: number) => danger ? reply(help(question)) : json(body, status);
  /** The daily stop, which nobody who may be having a hard time sees. */
  const stop = (body: Record<string, string>) =>
    struggling || gentle ? reply(help(question)) : json({ ...body, calm: true }, 429);
  // The AI declined, or nothing it quoted was real: that isn't an answer either.
  const final = (a: Answer) => a.answer === NO_ANSWER && danger ? help(question) : a;
  // Kept only past the limits below, or anyone could fill the table and push real chats out.
  const send = async (a: Answer) => {
    await keep(question, final(a), earlier);
    return reply(final(a));
  };

  const shown = toShow(await findPassages(question, earlier));
  if (!shown.length) return reply(final({ answered: false, answer: NO_ANSWER, passages: [] }));

  if (owner && (engine === "claude" || !pukuKey)) {
    const model = "claude-opus-5-6";
    const r = await relay({ model, effort: "low", system: SYSTEM, schema: SCHEMA, prompt: prompt(question, shown, earlier, danger) });
    const answer = "error" in r ? null : checked(r.output, shown);
    await record("claude on the Mac", model, tokens("error" in r ? null : r.usage), answer);
    return answer ? send(answer) : without({ error: "error" in r ? r.error : "That didn't work. Try again.", limit: "relay" }, 429);
  }

  // Limits, but not on Alex's own questions or a Supporter's. Hashed with a secret, and deleted after a day.
  const address = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const hash = (t: string) => sha256(`${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}|${t}`);
  const unlimited = owner ||
    (await isSupporter(pass, { products: PRODUCTS, environments: environments(Deno.env.get("PURCHASE_ENVIRONMENTS")) }));
  const perAddress = setting("ASK_PER_ADDRESS", 200);
  const { data: verdict, error } = unlimited ? { data: "ok", error: null } : await admin().rpc("count_question", {
    reader: await hash(`reader ${reader || address}`),
    address: await hash(`address ${address}`),
    // Someone having a hard time has only the limit of their internet address.
    reader_max: struggling || gentle ? perAddress : setting("ASK_PER_READER", 10),
    address_max: perAddress,
    total_max: setting("ASK_PER_DAY", 500),
  });
  if (error) throw error;
  if (verdict === "reader") return stop({ error: "That's all your questions for today. Come back tomorrow.", limit: "reader" });
  if (verdict !== "ok") return stop({ error: "Ask has answered all it can today. Come back tomorrow.", limit: "everyone" });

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
  );
  const answer = r.failure ? null : checked(r.output, shown);
  await record("puku", r.model, r.used, answer);
  if (answer) return send(answer);
  console.error("no usable answer from Puku:", r.failure);
  return without({ error: "Something went wrong" }, 500);
});
