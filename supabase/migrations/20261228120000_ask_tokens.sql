-- What each Ask answer used, for scripts/ask-usage.mts. No questions, answers or readers.

create table if not exists public.ask_tokens (
  id         uuid primary key default gen_random_uuid(),
  asked_at   timestamptz not null default now(),
  engine     text not null check (engine in ('puku', 'claude on the Mac', 'claude api')),
  model      text not null,                    -- the name the service gave back
  status     text not null check (status in ('answered', 'no answer', 'failed')),
  tokens_in  int,                              -- null when the service didn't say
  tokens_out int
);
create index if not exists ask_tokens_asked_at on public.ask_tokens (asked_at desc);
alter table public.ask_tokens enable row level security;
revoke all on public.ask_tokens from anon, authenticated;
grant select, insert, delete on public.ask_tokens to service_role;
