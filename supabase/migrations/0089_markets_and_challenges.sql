-- 0089_markets_and_challenges.sql
-- 1. market_watchlists: the markets a person follows on the Markets page, in
--    their order. One row each, so saving the list is a single upsert. Ids come
--    from web/lib/markets.ts. No prices are stored.
-- 2. challenges: what kind of goal it is, and which account a profit goal
--    counts. Progress is worked out from the trades, so the old streak columns
--    are no longer written. Existing rows are dollar goals.
-- Applied MANUALLY in the Supabase SQL Editor (never `supabase db push`).

create table if not exists public.market_watchlists (
  user_id    uuid        primary key references public.profiles(id) on delete cascade,
  symbols    text[]      not null default '{}'
             check (cardinality(symbols) <= 30 and array_to_string(symbols, ',', '') ~ '^([A-Z0-9]{2,15}(,[A-Z0-9]{2,15})*)?$'),
  updated_at timestamptz not null default now()
);
alter table public.market_watchlists enable row level security;
revoke all on public.market_watchlists from anon, authenticated;
grant select, insert, update, delete on public.market_watchlists to authenticated;

drop policy if exists market_watchlists_self on public.market_watchlists;
create policy market_watchlists_self on public.market_watchlists
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

alter table public.challenges
  add column if not exists kind text not null default 'profit' check (kind in ('streak', 'rules', 'profit')),
  add column if not exists broker_account_id uuid references public.broker_accounts(id) on delete set null;
-- Streaks and rule goals have no deadline.
alter table public.challenges alter column end_date drop not null;
