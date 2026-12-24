// Step 2 of sending a reading: every file must be in storage at its full size,
// then the reading counts as sent and Alex is told. Safe to call twice.
//
//   supabase functions deploy narration-complete --no-verify-jwt

import { missingFiles, type FileRow } from "../_shared/rules.ts";
import { admin, announce, json, serve, sha256, storedFiles } from "../_shared/server.ts";

serve(async (req) => {
  const { id, token } = (await req.json().catch(() => ({}))) as { id?: unknown; token?: unknown };
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id) || typeof token !== "string") {
    return json({ error: "Invalid request" }, 400);
  }
  const db = admin();
  const { data: n, error } = await db
    .from("narrations")
    .select("status, files")
    .eq("id", id)
    .eq("token_hash", await sha256(token))
    .maybeSingle();
  if (error) throw error;
  if (!n) return json({ error: "Not found" }, 404);
  if (n.status !== "uploading") return json({ ok: true });

  const missing = missingFiles(n.files as FileRow[], await storedFiles(db, id));
  if (missing.length) return json({ error: "Files missing", missing: missing.map((f) => f.name) }, 409);

  // Only one of two simultaneous calls gets the row back, so one email goes out.
  const { data: won, error: upErr } = await db
    .from("narrations")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "uploading")
    .select("id")
    .maybeSingle();
  if (upErr) throw upErr;
  // The reading is safe either way; storage-watch sends an email that failed.
  if (won) await announce(db, id).catch((err) => console.error("announce", err));
  return json({ ok: true });
});
