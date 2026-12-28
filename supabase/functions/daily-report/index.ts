// Once a day: yesterday's Ask tokens, new people and what they did in the app, to Slack.
// Also deletes app events older than 90 days, and the counts behind Ask's daily limits. { day?, preview: true } returns the words
// without sending them.
//
// Needs the function secrets SLACK_WEBHOOK_URL and CRON_SECRET. Schedule it with
// supabase/snippets/schedule-daily-report.sql

import { type Numbers, report, yesterday } from "../_shared/report.ts";
import { admin, json, serve, slack } from "../_shared/server.ts";

serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return json({ error: "Forbidden" }, 403);
  const { day = yesterday(), preview = false } = await req.json().catch(() => ({}));
  const db = admin();
  const { data, error } = await db.rpc("daily_numbers", { day });
  if (error) throw error;
  const text = report(day, data as Numbers);
  if (preview) return json({ text });

  const { error: old } = await db.from("app_events").delete().lt("at", new Date(Date.now() - 90 * 86400e3).toISOString());
  if (old) console.error("old events not deleted", old.message);
  const { error: counts } = await db.from("ask_usage").delete().lt("day", new Date().toISOString().slice(0, 10));
  if (counts) console.error("old counts not deleted", counts.message);
  if (!await slack(text)) throw new Error("the daily report didn't reach Slack");
  return json({ ok: true });
});
