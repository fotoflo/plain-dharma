// The whole text of one sutta, for reading in the app: { uid } in, { uid, title, source,
// paragraphs } out. Never an AI draft, because nobody has reviewed those.
//
// Callers have no account, so deploy without the JWT check:
//   supabase functions deploy sutta --no-verify-jwt

import { admin, json, serve } from "../_shared/server.ts";
import { isUid, suttaText } from "../_shared/sutta-text.ts";

serve(async (req) => {
  const uid = (await req.json().catch(() => null))?.uid;
  if (!isUid(uid)) return json({ error: "Which sutta?" }, 400);
  const { data, error } = await admin().from("sutta_passages").select("id, title, source, body")
    .eq("uid", uid).in("source", ["sujato", "published"]);
  if (error) throw error;
  const text = suttaText(uid, data);
  return text ? json(text) : json({ error: "No such sutta" }, 404);
});
