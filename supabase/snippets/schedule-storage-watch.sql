-- Run once in the Supabase SQL editor, after deploying storage-watch.
-- Put the same value here as the function's CRON_SECRET, and don't commit it.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('PASTE_CRON_SECRET_HERE', 'storage_watch_secret');

-- 01:10 UTC, 8:10 am in Chiang Mai.
select cron.schedule('storage-watch', '10 1 * * *', $$
  select net.http_post(
    url := 'https://ffoiltrarbdbibmymlqm.supabase.co/functions/v1/storage-watch',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'storage_watch_secret')
    ),
    body := '{}'::jsonb
  );
$$);
