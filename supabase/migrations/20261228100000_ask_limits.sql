-- Daily limits for the Ask tab, so it can stay free. Holds counts only: no questions, and
-- readers as hashes, which are deleted once the day (UTC) is over.

create table if not exists public.ask_usage (
  day   date not null,
  who   text not null,                       -- "reader <hash>", "address <hash>" or "everyone"
  asked int  not null default 0,
  primary key (day, who)
);
alter table public.ask_usage enable row level security;
revoke all on public.ask_usage from anon, authenticated;
grant select, insert, update, delete on public.ask_usage to service_role;

-- Counts one question and returns 'ok', or says whose limit is used up and counts nothing.
create or replace function public.count_question(
  reader text, address text, reader_max int, address_max int, total_max int
) returns text
language plpgsql volatile strict set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  used int;
begin
  perform pg_advisory_xact_lock(hashtext('ask_usage'));  -- one at a time, or two could both take the last place
  delete from public.ask_usage where day < today;
  select coalesce(max(asked), 0) into used from public.ask_usage where day = today and who = 'everyone';
  if used >= total_max then return 'everyone'; end if;
  select coalesce(max(asked), 0) into used from public.ask_usage where day = today and who = 'reader ' || reader;
  if used >= reader_max then return 'reader'; end if;
  select coalesce(max(asked), 0) into used from public.ask_usage where day = today and who = 'address ' || address;
  if used >= address_max then return 'reader'; end if;
  insert into public.ask_usage (day, who, asked)
  values (today, 'everyone', 1), (today, 'reader ' || reader, 1), (today, 'address ' || address, 1)
  on conflict (day, who) do update set asked = public.ask_usage.asked + 1;
  return 'ok';
end
$$;
revoke all on function public.count_question(text, text, int, int, int) from public, anon, authenticated;
grant execute on function public.count_question(text, text, int, int, int) to service_role;
