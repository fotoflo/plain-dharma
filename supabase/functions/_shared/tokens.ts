// Records what an answer used in ask_tokens, and tells Slack when Ask is busy. Never the
// question or who asked.

import type { Answer } from "./answer.ts";
import { admin, slack } from "./server.ts";
import type { Tokens } from "./usage.ts";

/** Not saving it never costs the reader their answer. */
export async function record(engine: "puku" | "claude on the Mac" | "claude api", model: string, used: Tokens, answer: Answer | null) {
  const status = !answer ? "failed" : answer.answered ? "answered" : "no answer";
  const db = admin();
  const { error } = await db.from("ask_tokens").insert({ engine, model, status, tokens_in: used.in, tokens_out: used.out });
  if (error) return console.error("tokens not recorded", error.message);
  if (!Deno.env.get("SLACK_WEBHOOK_URL")) return;
  const { data, error: unread } = await db.rpc("ask_busy");
  if (unread) return console.error("busy check", unread.message);
  for (const b of data) {
    await slack(`Ask is busy: ${b.answers} answers and ${Number(b.tokens).toLocaleString("en-US")} tokens in the last hour.`);
  }
}
