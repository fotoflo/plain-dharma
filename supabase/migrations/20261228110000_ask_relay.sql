-- TEMPORARY: lets Alex's own computer answer Alex's own questions until `ask` has an API key.
-- To remove: drop function relay_take(); drop table ask_relay, ask_relay_worker;

create table if not exists public.ask_relay (
  id       uuid primary key default gen_random_uuid(),
  asked_at timestamptz not null default now(),
  job      jsonb not null,           -- what to give Claude
  taken_at timestamptz,
  result   jsonb                     -- { "output": ... } or { "error": "limit" | "failed" }
);
create table if not exists public.ask_relay_worker (
  only_one boolean primary key default true check (only_one),
  seen_at  timestamptz not null default now()
);
alter table public.ask_relay enable row level security;
alter table public.ask_relay_worker enable row level security;
revoke all on public.ask_relay, public.ask_relay_worker from anon, authenticated;
grant select, insert, update, delete on public.ask_relay, public.ask_relay_worker to service_role;

-- The computer calls this every few seconds: it says "I'm here" and takes the next question.
create or replace function public.relay_take() returns table (id uuid, job jsonb)
language plpgsql volatile set search_path = ''
as $$
begin
  insert into public.ask_relay_worker (only_one) values (true)
  on conflict (only_one) do update set seen_at = now();
  delete from public.ask_relay r where r.asked_at < now() - interval '5 minutes';
  return query
    update public.ask_relay r set taken_at = now()
    where r.id = (
      select w.id from public.ask_relay w
      where w.taken_at is null and w.asked_at > now() - interval '1 minute'
      order by w.asked_at limit 1 for update skip locked)
    returning r.id, r.job;
end
$$;
revoke all on function public.relay_take() from public, anon, authenticated;
grant execute on function public.relay_take() to service_role;
