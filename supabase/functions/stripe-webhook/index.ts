// Stripe calls this when a checkout is paid: one message to Slack per donation.
//
// Needs the function secrets SLACK_WEBHOOK_URL and STRIPE_WEBHOOK_SECRET (the endpoint's signing secret, whsec_...).
// Deploy with --no-verify-jwt: Stripe has no account, and its signature is checked instead.

import { donationIn, donationText, isOurs, signedByStripe } from "../_shared/alerts.ts";
import { admin, json, OWNER, serve, slack } from "../_shared/server.ts";

serve(async (req) => {
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secret) return json({ error: "STRIPE_WEBHOOK_SECRET is not set" }, 503);
  const body = await req.text();
  if (!await signedByStripe(body, req.headers.get("stripe-signature"), secret)) return json({ error: "Bad signature" }, 400);
  const donation = donationIn(JSON.parse(body));
  if (!donation) return json({ ok: true, ignored: true });

  // Saved first, so a retry from Stripe says nothing. If Slack is down it's taken back, and Stripe's retry tells it.
  const db = admin();
  const { error } = await db.from("donations_told").insert({ session_id: donation.id });
  if (error?.code === "23505") return json({ ok: true, already: true });
  if (error) throw error;
  if (await slack(donationText(donation, isOurs(donation.customer_details?.email, OWNER())))) return json({ ok: true });
  const { error: kept } = await db.from("donations_told").delete().eq("session_id", donation.id);
  if (kept) console.error("donation not told, and it won't be tried again", donation.id, kept.message);
  return json({ error: "Slack didn't take it" }, 500);
});
