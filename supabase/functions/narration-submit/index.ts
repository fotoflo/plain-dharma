// Step 1 of sending a reading: check it, save the details, and return one
// upload link per file that hasn't arrived yet. A retry sends back the id and
// token from the first attempt and carries on.
//
// Callers have no account, so deploy without the JWT check:
//   supabase functions deploy narration-submit --no-verify-jwt

import { FULL_AT, missingFiles, parseSubmission, PER_EMAIL_PER_DAY } from "../_shared/rules.ts";
import { admin, BUCKET, json, serve, sha256, storedFiles, usage } from "../_shared/server.ts";

serve(async (req) => {
  const raw = await req.json().catch(() => null);
  const s = parseSubmission(raw);
  if (!s) return json({ error: "Invalid submission" }, 400);
  const db = admin();
  const row = {
    locale: s.locale,
    slug: s.slug,
    name: s.name,
    email: s.email,
    phone: s.phone,
    credit: s.credit,
    release_version: s.release,
    app_version: s.appVersion,
    files: s.files,
    takes: s.takes,
    bytes: s.bytes,
  };

  let id: string | null = null;
  let token: string | null = null;
  if (typeof raw.id === "string" && typeof raw.token === "string") {
    const { data } = await db
      .from("narrations")
      .update(row)
      .eq("id", raw.id)
      .eq("token_hash", await sha256(raw.token))
      .eq("status", "uploading")
      .select("id")
      .maybeSingle();
    if (data) {
      id = data.id;
      token = raw.token;
    } else {
      // Already complete: the reply to the last call was lost on the way.
      const { data: done } = await db
        .from("narrations")
        .select("id")
        .eq("id", raw.id)
        .eq("token_hash", await sha256(raw.token))
        .maybeSingle();
      if (done) return json({ id: raw.id, token: raw.token, uploads: [] });
    }
  }

  if (!id || !token) {
    const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count, error } = await db
      .from("narrations")
      .select("id", { count: "exact", head: true })
      .eq("email", s.email)
      .gte("created_at", dayAgo);
    if (error) throw error;
    if ((count ?? 0) >= PER_EMAIL_PER_DAY) return json({ error: "Too many today" }, 429);

    const used = (await usage(db)).reduce((n, b) => n + b.bytes, 0);
    if (used + s.bytes > FULL_AT) return json({ error: "Storage is full" }, 507);

    token = `${crypto.randomUUID()}${crypto.randomUUID()}`;
    const { data, error: insErr } = await db
      .from("narrations")
      .insert({ ...row, token_hash: await sha256(token) })
      .select("id")
      .single();
    if (insErr) throw insErr;
    id = data.id as string;
  }

  const uploads = [];
  for (const f of missingFiles(s.files, await storedFiles(db, id))) {
    const { data, error } = await db.storage
      .from(BUCKET)
      .createSignedUploadUrl(`${id}/${f.name}`, { upsert: true });
    if (error) throw error;
    uploads.push({ name: f.name, url: data.signedUrl });
  }
  return json({ id, token, uploads });
});
