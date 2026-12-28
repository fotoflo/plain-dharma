-- What people bought in the iPhone app, written by the `purchase` function after it has checked
-- Apple's signature. One row per transaction, so sending one again gives nothing more.
-- No name, email, account, price or country: only a hash of a random id the app made.

create table if not exists public.purchases (
  transaction_id text primary key check (transaction_id ~ '^[0-9]{1,30}$'),  -- Apple's
  product        text not null,
  what           text not null check (what in ('questions', 'review', 'tip')),
  amount         int  not null check (amount >= 0),       -- questions, or shares of a review
  talk           text,                                    -- the talk a review is for
  buyer          text not null check (buyer ~ '^[0-9a-f]{64}$'),
  environment    text not null check (environment in ('Production', 'Sandbox')),
  bought_at      timestamptz not null,
  recorded_at    timestamptz not null default now()
);
create index if not exists purchases_buyer on public.purchases (buyer);
alter table public.purchases enable row level security;
revoke all on public.purchases from anon, authenticated;
grant select, insert, update, delete on public.purchases to service_role;
