-- 0089_markets_and_challenges.sql
-- 1. market_watchlists: the markets a person follows on the Markets page, in
--    their order. One row each, so saving the list is a single upsert. Ids come
--    from web/lib/markets.ts. No prices are stored.
-- 2. challenges: what kind of goal it is, and which account a profit goal
--    counts. Progress is worked out from the trades, so the old streak columns
--    are no longer written. Existing rows are dollar goals.
--    'grow' compounds a small balance to a target (goal_target) level by level:
--    start_amount, the % risked per trade and the reward for each 1 risked.
--    'prop' is a prop firm challenge: the same, but the risk is a % of
--    start_amount, and it fails at max_loss_pct below start_amount.
-- 3. trades.challenge_id: the trades that count for a 'grow' or 'prop' challenge. Its
--    balance is start_amount plus their results. Deleting a challenge keeps them.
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
  add column if not exists kind text not null default 'profit' check (kind in ('streak', 'rules', 'profit', 'grow', 'prop')),
  add column if not exists broker_account_id uuid references public.broker_accounts(id) on delete set null,
  add column if not exists start_amount numeric,
  add column if not exists risk_pct numeric,
  add column if not exists reward_ratio numeric,
  add column if not exists max_loss_pct numeric;

alter table public.challenges drop constraint if exists challenges_grow_check;
alter table public.challenges add constraint challenges_grow_check check (
  kind not in ('grow', 'prop') or coalesce(
    start_amount > 0 and goal_target > start_amount and risk_pct > 0 and risk_pct <= 50 and reward_ratio > 0
      and (kind = 'grow' or (max_loss_pct > 0 and max_loss_pct <= 100)),
    false)
);

-- Streaks and rule goals have no deadline.
alter table public.challenges alter column end_date drop not null;

alter table public.trades
  add column if not exists challenge_id uuid references public.challenges(id) on delete set null;
create index if not exists trades_challenge_id_idx on public.trades(challenge_id) where challenge_id is not null;
