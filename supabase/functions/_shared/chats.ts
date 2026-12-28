// Keeps questions and answers for a while, to improve Ask. Off until the secret ASK_KEEP_CHATS
// is "yes": the privacy page has to say so first. Nothing about who asked, and nothing goes to
// Slack or the daily report. The table and when rows go: migrations/20261229000000_ask_chats.sql.

import type { Answer, Turn } from "./answer.ts";
import { admin, sha256 } from "./server.ts";

/** Never throws: not saving it never costs the reader their answer. */
export async function keep(question: string, answer: Answer, earlier: Turn[]): Promise<void> {
  if (Deno.env.get("ASK_KEEP_CHATS") !== "yes") return;
  try {
    // Ties a conversation's turns together without a number from the app. As short as
    // questionIn() cuts it, so the first turn and the later ones agree. Two people whose
    // first question and answer were the same share one.
    const first = earlier[0] ?? { question, answer: answer.answer.trim().slice(0, 1500) };
    const db = admin();
    const { error } = await db.from("ask_chats").insert({
      chat: (await sha256(JSON.stringify([first.question, first.answer]))).slice(0, 16),
      turn: earlier.length + 1,
      question,
      answer: answer.answer,
      answered: answer.answered,
      suttas: answer.passages.map((p) => p.uid),
    });
    // Never the message: it can hold the row.
    if (error) return console.error("chat not kept", error.code);
    const { error: unpruned } = await db.rpc("prune_ask_chats");
    if (unpruned) console.error("chats not pruned", unpruned.code);
  } catch (err) {
    console.error("chat not kept", (err as Error).name);
  }
}
