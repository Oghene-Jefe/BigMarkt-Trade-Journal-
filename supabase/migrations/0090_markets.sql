-- 0090_markets.sql
-- 1. market_watchlists: the markets a person follows on the Markets page, in
--    their order. One row each, so saving the list is a single upsert. Ids come
--    from web/lib/markets.ts. No prices are stored.
-- 2. feature_access: pages that are live but still locked. Admins and preview
--    accounts get in; everyone else sees "Awaiting approval". To open Markets to
--    everyone: update public.feature_access set open_to_all = true where feature = 'markets';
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

create table if not exists public.feature_access (
  feature          text    primary key,
  open_to_all      boolean not null default false,
  preview_user_ids uuid[]  not null default '{}'
);
-- Read only through can_use_feature().
alter table public.feature_access enable row level security;
revoke all on public.feature_access from anon, authenticated;
insert into public.feature_access (feature) values ('markets') on conflict do nothing;

create or replace function public.can_use_feature(p_feature text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and (
    coalesce((
      select f.open_to_all or auth.uid() = any (f.preview_user_ids)
      from public.feature_access f
      where f.feature = p_feature
    ), false)
    or coalesce(public.is_admin(auth.uid()), false)
  );
$$;
revoke all on function public.can_use_feature(text) from public, anon;
grant execute on function public.can_use_feature(text) to authenticated;
