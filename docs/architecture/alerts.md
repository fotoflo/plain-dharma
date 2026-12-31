# Slack alerts: new accounts and donations

One message for each, in the channel the daily report posts to (the function secret `SLACK_WEBHOOK_URL`). More than one person reads it, so a message never says who.

- 🌱 New account on Plain Dharma. 9 in all.
- 💛 Donation to Plain Dharma: $10.00, with the PDF. Open in Stripe

Alex's own accounts (any +tag of `CONTACT_TO_EMAIL`), the app reviewer's, and Stripe test payments read "🧪 Test, not a reader." They're sent rather than hidden, so a trial run shows that the alerts work.

## New accounts

A trigger on `auth.users` calls the function `new-account` through `pg_net` when an address is first confirmed, on the website or in the app. Asking for a link isn't enough, and signing in again does nothing. The request leaves after the sign-in is saved, and an error in the trigger is only a warning, so an alert can't stop a sign-in. It isn't sent again if Slack is down; the daily report still counts the account.

## Donations

Stripe calls `stripe-webhook` when a checkout is paid. The function checks Stripe's signature, then that `/api/checkout` made the checkout (`metadata.app` is `plain_dharma`), because the Stripe account can take payments for other things. `donations_told` keeps the checkout's id, so a retry isn't a second message. If Slack is down the id is removed again and Stripe is asked to retry.

## Setting it up

1. Deploy both functions. Neither caller has an account, so the token check is off:
   ```bash
   supabase functions deploy new-account stripe-webhook --no-verify-jwt --project-ref ffoiltrarbdbibmymlqm
   ```
2. Run `supabase/migrations/20261231120000_account_and_donation_alerts.sql` in the SQL editor. It uses `pg_net` and the secret from `schedule-storage-watch.sql`.
3. In Stripe, in the account that takes the donations, add a webhook endpoint for `https://ffoiltrarbdbibmymlqm.supabase.co/functions/v1/stripe-webhook` with the events `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
4. Put its signing secret (`whsec_…`) in Supabase, under Edge Functions, Secrets, as `STRIPE_WEBHOOK_SECRET`. Never in this repo, which is public.

Deploy the website too: a checkout made before `metadata.app` existed is ignored.

## In-app purchases, later

Apple doesn't go through Stripe. When the Supporter subscription goes on sale, the function that checks Apple's signed purchase can call `slack()` the first time it writes one down. Renewals need Apple's server notifications as well.

## Files

- `supabase/functions/new-account/`, `supabase/functions/stripe-webhook/`
- `supabase/functions/_shared/alerts.ts` (words, what counts, the signature) and its test
- `supabase/migrations/20261231120000_account_and_donation_alerts.sql`
