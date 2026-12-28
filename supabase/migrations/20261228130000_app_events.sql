-- What people do in the app, for the daily report on Slack, and the alert when Ask is busy.
-- Names of things only: never what someone asked, wrote or highlighted, and never an account.

create table if not exists public.app_events (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  -- The app's random id, "<random>.<when it was installed>". Not an account.
  install     text not null check (install ~ '^[0-9]{1,10}\.[0-9]{10}$'),
  name        text not null check (name in
                ('open', 'screen', 'finished', 'listen', 'highlight', 'note', 'sign_in', 'ask', 'error')),
  slug        text check (slug ~ '^[a-z0-9/._-]{1,80}$'),         -- the talk or screen
  detail      text check (detail ~ '^[A-Za-z0-9 ._-]{1,40}$'),    -- who was asked, or the kind of error
  app_version text check (app_version ~ '^[0-9.]{1,12}$')
);
create index if not exists app_events_at on public.app_events (at);
create index if not exists app_events_install on public.app_events (install, at);

-- The app adds rows with the public key, and can't read any.
alter table public.app_events enable row level security;
revoke all on public.app_events from anon, authenticated;
grant insert (install, name, slug, detail, app_version) on public.app_events to anon;
grant select, insert, delete on public.app_events to service_role;
drop policy if exists app_events_add on public.app_events;
create policy app_events_add on public.app_events for insert to anon with check (true);

-- Anyone can find the public key, so there's a ceiling. Over it, rows are dropped quietly.
create or replace function public.app_events_ceiling() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.app_events where install = new.install and at > now() - interval '1 day') >= 500
     or (select count(*) from public.app_events where at > now() - interval '1 day') >= 20000 then
    return null;
  end if;
  return new;
end $$;
revoke all on function public.app_events_ceiling() from public, anon, authenticated;
drop trigger if exists app_events_ceiling on public.app_events;
create trigger app_events_ceiling before insert on public.app_events
  for each row execute function public.app_events_ceiling();

-- One row: when the last "Ask is busy" message went out.
create table if not exists public.ask_busy_alert (
  only_one boolean primary key default true check (only_one),
  sent_at  timestamptz not null default '-infinity'
);
insert into public.ask_busy_alert default values on conflict do nothing;
alter table public.ask_busy_alert enable row level security;
revoke all on public.ask_busy_alert from anon, authenticated;
grant select, update on public.ask_busy_alert to service_role;

-- The last hour's numbers if Ask is busy and nobody has been told for an hour, else nothing.
-- Busy is 50,000 tokens in an hour: about 7 to 10 answers.
create or replace function public.ask_busy() returns table (answers int, tokens bigint)
language plpgsql set search_path = '' as $$
begin
  select count(*)::int, coalesce(sum(coalesce(tokens_in, 0) + coalesce(tokens_out, 0)), 0)
    into answers, tokens
    from public.ask_tokens where asked_at > now() - interval '1 hour';
  if tokens < 50000 then return; end if;
  update public.ask_busy_alert set sent_at = now() where sent_at <= now() - interval '1 hour';
  if found then return next; end if;
end $$;
revoke all on function public.ask_busy() from public, anon, authenticated;
grant execute on function public.ask_busy() to service_role;

-- One day's numbers, midnight to midnight in Chiang Mai, beside the 7 days before it.
create or replace function public.daily_numbers(day date) returns jsonb
language sql stable security definer set search_path = '' as $$
  with span as (
    select day::timestamp at time zone 'Asia/Bangkok' as t0, (day + 1)::timestamp at time zone 'Asia/Bangkok' as t1
  ),
  asked as (select a.* from public.ask_tokens a, span where asked_at >= t0 and asked_at < t1),
  asked_week as (select a.* from public.ask_tokens a, span where asked_at >= t0 - interval '7 days' and asked_at < t0),
  today as (select e.* from public.app_events e, span where at >= t0 and at < t1),
  week as (select e.*, (at at time zone 'Asia/Bangkok')::date as d
           from public.app_events e, span where at >= t0 - interval '7 days' and at < t0)
  select jsonb_build_object(
    'asked', (select count(*) from asked),
    'failed', (select count(*) from asked where status = 'failed'),
    'tokens', (select coalesce(sum(coalesce(tokens_in, 0) + coalesce(tokens_out, 0)), 0) from asked),
    'tokens_week', (select coalesce(sum(coalesce(tokens_in, 0) + coalesce(tokens_out, 0)), 0) from asked_week),
    'engines', (select coalesce(jsonb_object_agg(engine, n), '{}') from (select engine, count(*) n from asked group by 1) x),
    'accounts', (select count(*) from auth.users, span where created_at < t1),
    'accounts_new', (select count(*) from auth.users, span where created_at >= t0 and created_at < t1),
    'events_ever', exists (select 1 from public.app_events),
    'people', (select count(distinct install) from today),
    'people_new', (select count(distinct install) from today, span
                   where to_timestamp(split_part(install, '.', 2)::bigint) >= t0),
    'people_back', (select count(distinct install) from today where install in (select install from week)),
    'people_week', (select count(distinct (d, install)) from week),
    'did', (select coalesce(jsonb_object_agg(name, n), '{}') from (select name, count(*) n from today group by 1) x),
    'did_week', (select coalesce(jsonb_object_agg(name, n), '{}') from (select name, count(*) n from week group by 1) x),
    'top', (select coalesce(jsonb_agg(jsonb_build_array(slug, n)), '[]') from
             (select slug, count(distinct install) n from today where name = 'screen' and slug <> 'home'
              group by 1 order by 2 desc, 1 limit 3) x),
    'hour', (select extract(hour from at at time zone 'Asia/Bangkok')::int from today group by 1 order by count(*) desc, 1 limit 1)
  )
$$;
revoke all on function public.daily_numbers(date) from public, anon, authenticated;
grant execute on function public.daily_numbers(date) to service_role;
