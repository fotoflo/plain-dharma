-- Answers for readers who left the app while Ask was still writing, and the phone to tell.
-- The question is never here. A row goes when the app has the answer, and within a day whatever happens.
create table if not exists public.ask_waiting (
  ticket  text primary key check (ticket ~ '^[0-9a-f]{64}$'),  -- a hash: only the app has the ticket itself
  at      timestamptz not null default now(),
  phone   text check (phone ~ '^ExponentPushToken\[[A-Za-z0-9_-]{10,60}\]$'),  -- cleared when it has been told
  answer  jsonb
);
create index if not exists ask_waiting_at on public.ask_waiting (at);
alter table public.ask_waiting enable row level security;
revoke all on public.ask_waiting from anon, authenticated;
grant select, insert, update, delete on public.ask_waiting to service_role;

-- Every hour, so nothing is kept longer than a day.
select cron.schedule('ask-waiting', '5 * * * *',
  $$delete from public.ask_waiting where at < now() - interval '22 hours'$$);
