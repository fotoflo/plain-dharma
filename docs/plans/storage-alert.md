# Storage alert at 900 MB

*Decided 25 Dec 2026. Built, not deployed, so not running yet. Deploy steps: [narration.md](../architecture/narration.md).*

## Decision

1. Alex: "Can you make a notifier when our storage gets to, say, 900 megabytes in Superbase?"
2. Alex on Cloudflare R2: "I think that can wait." We stay on Supabase Storage.

## Why 900 MB

1. Supabase Free includes 1 GB of file storage and caps each file at 50 MB. Pro includes 100 GB. Source: https://supabase.com/pricing (read 25 Dec 2026).
2. The files listed in `packages/content/asset-version.json` add up to **501 MB** today: archive 192, downloads 162, audio 76, audio masters 40, illustrations 31.
3. That is a floor. The private `audio-archive` bucket is not in that map, and its size was not checked. The true total could already be higher.
4. Which Supabase plan the project is on was not checked.

## Design

1. A SQL function sums `(metadata->>'size')::bigint` over `storage.objects`, across all buckets, with a subtotal per bucket.
2. A new Edge Function, `storage-watch`, calls it with the service role and emails `CONTACT_TO_EMAIL` through Resend, the service `src/app/api/contact/route.ts` already uses.
3. `pg_cron` calls the function once a day through `pg_net`, with the key held in Supabase Vault. Source: https://supabase.com/docs/guides/functions/schedule-functions
4. It emails once on crossing 900 MB and again at each further 25 MB. A one-row table remembers the last level sent, so it does not nag daily.
5. The email gives the total and the subtotal per bucket.
6. The first run always sends one email with the current total. That proves the alert works and answers the unknown in "Why 900 MB", item 3.
7. If the check itself fails, it emails that too. A silent alert is worse than none.
8. The same daily run resends any "new reading" email that failed the first time.

## What to do when it fires

1. Move or delete `archive/` (192 MB of superseded takes and old builds).
2. Or move to Supabase Pro, or set up R2.

## Needs from Alex

1. Access to deploy to Supabase project `ffoiltrarbdbibmymlqm`, and `RESEND_API_KEY` set as an Edge Function secret.

## Measured by

1. The first-run email arrives.
2. A test run with the threshold set below the current total sends exactly one alert.
