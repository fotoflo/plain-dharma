-- Tells Slack about each new account and each donation (docs/architecture/alerts.md).
-- Deploy the functions new-account and stripe-webhook first.

-- Donations already told, by Stripe's checkout id, so a retry from Stripe isn't a second message. No person in it.
create table if not exists public.donations_told (
  session_id text primary key,
  at         timestamptz not null default now()
);
alter table public.donations_told enable row level security;
revoke all on public.donations_told from anon, authenticated;
grant select, insert, delete on public.donations_told to service_role;

-- An account is new once its address is confirmed: asking for a link with someone else's address isn't enough.
-- pg_net sends the request after the sign-in is saved, so nobody waits for it, and any error here is
-- swallowed: an alert must never stop a sign-in. Uses the secret from schedule-storage-watch.sql.
create or replace function public.tell_new_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://ffoiltrarbdbibmymlqm.supabase.co/functions/v1/new-account',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'storage_watch_secret')
    ),
    body := jsonb_build_object('id', new.id)
  );
  return null;
exception when others then
  raise warning 'new account not told: %', sqlerrm;
  return null;
end $$;
revoke all on function public.tell_new_account() from public, anon, authenticated;

drop trigger if exists tell_new_account_made on auth.users;
create trigger tell_new_account_made after insert on auth.users
  for each row when (new.email_confirmed_at is not null)
  execute function public.tell_new_account();
drop trigger if exists tell_new_account_confirmed on auth.users;
create trigger tell_new_account_confirmed after update on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.tell_new_account();
