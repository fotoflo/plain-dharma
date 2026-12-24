-- Reader narrations, and the storage alert. See docs/plans/narrators.md and
-- docs/plans/storage-alert.md.
--
-- Contact details live here, so nobody but the service role may touch any of
-- it: row-level security is on with no policies, and the grants are revoked.
-- Everything goes through the Edge Functions.

create table if not exists public.narrations (
  id              uuid primary key default gen_random_uuid(),
  token_hash      text not null,             -- sha-256; the phone keeps the token
  status          text not null default 'uploading'
                  check (status in ('uploading', 'sent', 'approved', 'declined', 'withdrawn')),
  locale          text not null,
  slug            text not null,
  name            text not null,
  email           text not null,
  phone           text,
  credit          text not null,
  release_version text not null,             -- which wording they agreed to
  released_at     timestamptz not null default now(),
  app_version     text not null default '',
  files           jsonb not null,            -- [{name, durationMs, bytes}]
  takes           jsonb not null,            -- chosen takes, in reading order
  bytes           bigint not null,
  created_at      timestamptz not null default now(),
  sent_at         timestamptz,
  notified_at     timestamptz                -- null after sent_at = email still owed
);

create index if not exists narrations_email_idx on public.narrations (email, created_at);
create index if not exists narrations_owed_idx on public.narrations (sent_at)
  where status = 'sent' and notified_at is null;

alter table public.narrations enable row level security;
revoke all on public.narrations from anon, authenticated;
grant select, insert, update, delete on public.narrations to service_role;

-- Private. 50 MB a file, which is also the Free plan's ceiling.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('narrations', 'narrations', false, 52428800, array['audio/mp4'])
on conflict (id) do nothing;

-- Bytes per bucket. The storage schema isn't reachable over the API, hence a
-- function; only the service role may call it.
create or replace function public.storage_usage()
returns table (bucket text, bytes bigint)
language sql stable security definer set search_path = ''
as $$
  select bucket_id, coalesce(sum((metadata->>'size')::bigint), 0)::bigint
  from storage.objects group by bucket_id order by 2 desc
$$;
revoke all on function public.storage_usage() from public, anon, authenticated;
grant execute on function public.storage_usage() to service_role;

-- One row: the last level the storage alert was sent for.
create table if not exists public.storage_alert (
  id         boolean primary key default true check (id),
  level      int not null default -1,         -- -1 = the first email is still to go
  checked_at timestamptz
);
insert into public.storage_alert default values on conflict do nothing;
alter table public.storage_alert enable row level security;
revoke all on public.storage_alert from anon, authenticated;
grant select, update on public.storage_alert to service_role;
