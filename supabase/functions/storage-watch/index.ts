// Once a day: email Alex when storage reaches 900 MB and at every 25 MB after,
// and send any "new reading" email that failed the first time. The very first
// run always writes, to show the alert works and to give the real total.
//
//   supabase functions deploy storage-watch --no-verify-jwt
// Then schedule it: supabase/snippets/schedule-storage-watch.sql

import { alertLevel, MB, shouldAlert } from "../_shared/rules.ts";
import { admin, announce, email, json, serve, usage } from "../_shared/server.ts";

serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return json({ error: "Forbidden" }, 403);
  const db = admin();

  let buckets;
  try {
    buckets = await usage(db);
  } catch (err) {
    await email("owner", "Plain Dharma: the storage check failed", `The daily check couldn't read storage:\n\n${JSON.stringify(err)}`);
    throw err;
  }
  const total = buckets.reduce((n, b) => n + b.bytes, 0);
  const level = alertLevel(total);
  const { data, error } = await db.from("storage_alert").select("level").single();
  if (error) throw error;

  if (shouldAlert(level, data.level)) {
    const mb = (n: number) => `${Math.round(n / MB)} MB`;
    await email(
      "owner",
      level > 0 ? `Plain Dharma storage is at ${mb(total)}` : `Plain Dharma storage alert is on (${mb(total)} used)`,
      [
        level > 0
          ? `Supabase storage is using ${mb(total)}. The Free plan stops at 1 GB, and new readings are refused from 950 MB.`
          : `The daily storage check is running. ${mb(total)} is in use. You'll hear from it again at 900 MB.`,
        "",
        ...buckets.map((b, i) => `${i + 1}. ${b.bucket}: ${mb(b.bytes)}`),
        "",
        "The quickest room to make is archive/ in the assets bucket: old takes and old builds, about 190 MB in December 2026.",
      ].join("\n"),
    );
  }
  // Going back down resets it, so the next climb past 900 MB is reported again.
  await db.from("storage_alert").update({ level, checked_at: new Date().toISOString() }).eq("id", true);

  const { data: owed } = await db
    .from("narrations")
    .select("id")
    .eq("status", "sent")
    .is("notified_at", null)
    .limit(20);
  for (const n of owed ?? []) await announce(db, n.id).catch((err) => console.error("announce", err));
  return json({ ok: true, total, level });
});
