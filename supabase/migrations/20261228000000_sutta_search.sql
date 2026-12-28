-- Search over every sutta by passage, for the Ask tab. Built by scripts/sutta-search.ts.
-- Only the service role may touch it: readers go through the sutta-search Edge Function.

create extension if not exists vector with schema extensions;

-- Pāli as people type it: lower case, no accents ("Anattā" and "anatta" are one word).
create or replace function public.fold_pali(t text) returns text
language sql immutable strict parallel safe set search_path = ''
as $$ select translate(lower(t), 'āīūṁṃṅñṇṭḍḷ', 'aiummnnntdl') $$;

create table if not exists public.sutta_passages (
  id         text primary key,               -- "mn63:5.1", the first segment id
  uid        text not null,                  -- "mn63"
  title      text not null,
  slug       text,                           -- set when the talk is on the site
  from_id    text,                           -- SuttaCentral segment ids, for exact links;
  to_id      text,                           -- null where a published talk isn't lined up yet
  heading    text,
  source     text not null check (source in ('published', 'draft', 'sujato')),
  body       text not null,
  pali       text not null default '',       -- the same segments in Pāli: what an answer should rest on
  category   text,
  tags       text[] not null default '{}',
  embedding  extensions.vector(384) not null, -- gte-small, normalized
  fts        tsvector generated always as (
    setweight(to_tsvector('english', title || ' ' || coalesce(heading, '')), 'A') ||
    setweight(to_tsvector('english', body), 'B')
  ) stored,
  fts_pali   tsvector generated always as (to_tsvector('simple', public.fold_pali(pali))) stored
);

create index if not exists sutta_passages_fts_idx on public.sutta_passages using gin (fts);
create index if not exists sutta_passages_fts_pali_idx on public.sutta_passages using gin (fts_pali);
create index if not exists sutta_passages_uid_idx on public.sutta_passages (uid);
-- No vector index: at this size an exact scan is quick, and it never misses a match.

alter table public.sutta_passages enable row level security;
revoke all on public.sutta_passages from anon, authenticated;
grant select, insert, update, delete on public.sutta_passages to service_role;

-- A question as a Pāli query. Pāli words change their endings, so each word matches as the
-- start of one. The commonest Sanskrit spellings are turned into Pāli first. A word that the
-- suttas' English uses is taken as English: "money" isn't the start of moneyya, sagehood.
create or replace function public.pali_query(question text) returns tsquery
language sql stable strict set search_path = ''
as $$
  select string_agg(quote_literal(coalesce(v.pali, w.word)) || ':*', ' | ')::tsquery
  from regexp_split_to_table(public.fold_pali(question), '[^a-z]+') as w(word)
  left join (values ('karma', 'kamma'), ('dharma', 'dhamma'), ('nirvana', 'nibban'), ('nibbana', 'nibban'),
    ('sutra', 'sutta'), ('dhyana', 'jhana'), ('maitri', 'metta'), ('anatman', 'anatta'), ('skandha', 'khandha'),
    ('skandhas', 'khandha'), ('prajna', 'panna'), ('samskara', 'sankhar'), ('bodhisattva', 'bodhisatt')
  ) as v(sanskrit, pali) on v.sanskrit = w.word
  where length(w.word) >= 4 and to_tsvector('english', w.word) <> ''
    and (v.pali is not null
      or not exists (select 1 from public.sutta_passages p where p.fts @@ plainto_tsquery('english', w.word)))
$$;

-- Ranks by meaning, by English words and by Pāli words, then adds them up (reciprocal rank fusion). A question
-- is matched on any of its words, since few passages contain them all. The suttas repeat
-- each other a lot, so each may fill only `per_sutta` of the places.
create or replace function public.search_suttas(
  query_text text,
  query_embedding extensions.vector(384),
  match_count int default 8,
  per_sutta int default 2
)
returns table (
  id text, uid text, title text, slug text, from_id text, to_id text, heading text,
  source text, body text, pali text, category text, tags text[], similarity float
)
language sql stable set search_path = public, extensions
as $$
  with q as (
    select nullif(replace(plainto_tsquery('english', query_text)::text, '&', '|'), '')::tsquery as words
  ),
  by_meaning as (
    select p.id, row_number() over (order by p.embedding <=> query_embedding) as rank
    from sutta_passages p order by p.embedding <=> query_embedding limit 100
  ),
  by_words as (
    select p.id, row_number() over (order by ts_rank_cd(p.fts, q.words, 1) desc) as rank
    from sutta_passages p, q where p.fts @@ q.words
    order by ts_rank_cd(p.fts, q.words, 1) desc limit 100
  ),
  by_pali as (
    select p.id, row_number() over (order by ts_rank_cd(p.fts_pali, k.words, 1) desc) as rank
    from sutta_passages p, (select public.pali_query(query_text) as words) k where p.fts_pali @@ k.words
    order by ts_rank_cd(p.fts_pali, k.words, 1) desc limit 100
  ),
  scored as (
    select r.id, sum(r.weight / (50 + r.rank)) as score
    from (
      select m.id, m.rank, 1.0 as weight from by_meaning m
      union all select w.id, w.rank, 0.5 from by_words w
      union all select k.id, k.rank, 1.0 from by_pali k
    ) r group by r.id
  ),
  placed as (
    select p.*, s.score, row_number() over (partition by p.uid order by s.score desc) as place
    from scored s join sutta_passages p on p.id = s.id
  )
  select id, uid, title, slug, from_id, to_id, heading, source, body, pali, category, tags,
         1 - (embedding <=> query_embedding)
  from placed where place <= per_sutta
  order by score desc limit least(match_count, 30);
$$;

revoke all on function public.pali_query(text) from public, anon, authenticated;
grant execute on function public.pali_query(text) to service_role;
revoke all on function public.search_suttas(text, extensions.vector, int, int) from public, anon, authenticated;
grant execute on function public.search_suttas(text, extensions.vector, int, int) to service_role;
