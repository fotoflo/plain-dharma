// For testing: when Alex picks Claude in the app, Alex's own questions are answered by Claude Code on
// Alex's own computer, which fetches them from the ask_relay table (scripts/ask-relay.ts).
// Nobody else's questions go there. Off unless ASK_RELAY_USER, Alex's user id, is set.

import { admin } from "./server.ts";
import type { Usage } from "./usage.ts";

const WAIT_MS = 75_000;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** True only for a request that carries the signed-in session of ASK_RELAY_USER, Alex. */
export async function isOwner(req: Request): Promise<boolean> {
  const user = Deno.env.get("ASK_RELAY_USER");
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!user || !token) return false;
  const { data, error } = await admin().auth.getUser(token); // Supabase checks the token itself
  return !error && data.user?.id === user;
}

/** Claude's output, or a sentence for the reader saying why there is none. */
export async function relay(job: Record<string, unknown>): Promise<{ output: unknown; usage?: Usage } | { error: string }> {
  const db = admin();
  const { data: worker } = await db.from("ask_relay_worker").select("seen_at").maybeSingle();
  if (!worker || Date.now() - Date.parse(worker.seen_at) > 20_000) {
    return { error: "The computer that answers is off. Try again later." };
  }
  const { data: row, error } = await db.from("ask_relay").insert({ job }).select("id").single();
  if (error) throw error;
  try {
    for (const end = Date.now() + WAIT_MS; Date.now() < end; await sleep(700)) {
      const { data } = await db.from("ask_relay").select("result").eq("id", row.id).maybeSingle();
      if (!data) break;
      if (data.result?.error === "limit") return { error: "Claude's usage limit is reached for now. Try again later." };
      if (data.result?.error) return { error: "That didn't work. Try again." };
      if (data.result) return { output: data.result.output, usage: data.result.usage };
    }
    return { error: "The answer took too long. Try again." };
  } finally {
    await db.from("ask_relay").delete().eq("id", row.id); // questions aren't kept
  }
}
