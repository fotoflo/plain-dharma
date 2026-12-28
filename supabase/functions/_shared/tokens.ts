// Records what an answer used in ask_tokens. Never the question or who asked.

import type { Answer } from "./answer.ts";
import { admin } from "./server.ts";
import type { Tokens } from "./usage.ts";

/** Not saving it never costs the reader their answer. */
export async function record(engine: "puku" | "claude on the Mac" | "claude api", model: string, used: Tokens, answer: Answer | null) {
  const status = !answer ? "failed" : answer.answered ? "answered" : "no answer";
  const { error } = await admin().from("ask_tokens").insert({ engine, model, status, tokens_in: used.in, tokens_out: used.out });
  if (error) console.error("tokens not recorded", error.message);
}
