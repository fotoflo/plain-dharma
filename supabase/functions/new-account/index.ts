// Called by the database when an account's address is confirmed (tell_new_account): one message to Slack, which says
// that somebody joined and not who.
//
// Needs the function secrets SLACK_WEBHOOK_URL and CRON_SECRET. Deploy with --no-verify-jwt.

import { accountText, isOurs } from "../_shared/alerts.ts";
import { admin, json, OWNER, serve, slack } from "../_shared/server.ts";

serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return json({ error: "Forbidden" }, 403);
  const { id } = await req.json().catch(() => ({}));
  if (typeof id !== "string") return json({ error: "Which account?" }, 400);
  const db = admin();
  const { data, error } = await db.auth.admin.getUserById(id);
  if (error) throw error;
  // how many there are is a nicety: without it the message still goes
  const { data: all } = await db.auth.admin.listUsers({ page: 1, perPage: 1 });
  const total = all && "total" in all && typeof all.total === "number" ? all.total : null;
  return json({ ok: await slack(accountText(total, isOurs(data.user.email, OWNER()))) });
});
