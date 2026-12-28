-- Questions and answers from Ask, kept to improve it. Only the service role can read them.
-- Nothing here says who asked: no reader number, account, device, address or time of day.
-- (With a time, a row could be matched to the "ask" event in app_events, which has a random
-- number for each copy of the app.) A question can still hold a name that someone typed.

create table if not exists public.ask_chats (
  id       uuid primary key default gen_random_uuid(),
  day      date not null default (now() at time zone 'utc')::date,
  chat     text not null,      -- the same for every turn of a conversation; made from its first turn
  turn     int  not null,      -- 1 for the first question
  question text not null,
  answer   text not null,
  answered boolean not null,
  suttas   text[] not null default '{}'
);
create index if not exists ask_chats_day on public.ask_chats (day);
alter table public.ask_chats enable row level security;
revoke all on public.ask_chats from public, anon, authenticated;
grant select, insert, delete on public.ask_chats to service_role;

-- 14 days or 30 MB, whichever comes first, oldest first.
create or replace function public.prune_ask_chats(max_days int default 14, max_bytes bigint default 30 * 1024 * 1024)
returns void
language sql volatile set search_path = ''
as $$
  delete from public.ask_chats where day <= (now() at time zone 'utc')::date - max_days;
  delete from public.ask_chats where id in (
    select id from (
      select id, sum(pg_column_size(c.*)) over (order by day desc, id) as kept from public.ask_chats c
    ) sized where kept > max_bytes
  );
$$;
revoke all on function public.prune_ask_chats(int, bigint) from public, anon, authenticated;
grant execute on function public.prune_ask_chats(int, bigint) to service_role;

-- Every night, so they go on time even when nobody asks. In the database: no key, no function.
create extension if not exists pg_cron;
select cron.schedule('prune-ask-chats', '5 0 * * *', 'select public.prune_ask_chats()');
