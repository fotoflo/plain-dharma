// Finds the passages that best answer a reader's question: { question } in,
// { passages } out, each with its Pāli. It doesn't write an answer; `ask` does.
//
// Callers have no account, so deploy without the JWT check:
//   supabase functions deploy sutta-search --no-verify-jwt

import { findPassages, questionIn } from "../_shared/find.ts";
import { json, serve } from "../_shared/server.ts";

serve(async (req) => {
  const { question } = await questionIn(req);
  if (!question) return json({ error: "Ask a question" }, 400);
  return json({ passages: await findPassages(question) });
});
