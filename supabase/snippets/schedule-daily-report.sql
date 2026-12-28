-- Run once, after deploying daily-report and schedule-storage-watch.sql, whose secret it uses.
-- 01:20 UTC, 8:20 am in Chiang Mai.
select cron.schedule('daily-report', '20 1 * * *', $$
  select net.http_post(
    url := 'https://ffoiltrarbdbibmymlqm.supabase.co/functions/v1/daily-report',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'storage_watch_secret')
    ),
    body := '{}'::jsonb
  );
$$);
