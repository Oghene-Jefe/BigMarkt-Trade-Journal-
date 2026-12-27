-- 0088_admin_messaging.sql
-- 1. admin_alerts: what admins hear about on Telegram. Triggers queue a row and
--    ping the website, which sends it. Support messages and sign-ups are written
--    straight to the database by the browser and the app, so only the database
--    sees them all.
-- 2. email_preferences and announcement_emails: who gets admin emails, and how
--    many went out (the email plan has a daily limit shared with login emails).
-- 3. push_subscriptions: browsers and home screen icons that allowed pop-ups.
--
-- All four tables are server-only: RLS on, no policies, no grants.
-- Applied MANUALLY in the Supabase SQL Editor (never `supabase db push`).

create extension if not exists pg_net;

-- 1. Alerts for admins -------------------------------------------------------

create table if not exists public.admin_alerts (
  id         bigint generated always as identity primary key,
  kind       text        not null check (kind in ('support', 'signup', 'trade', 'dispute', 'account_deleted')),
  user_id    uuid        references public.profiles(id) on delete cascade,
  ref_id     uuid,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  sent_at    timestamptz
);
create index if not exists admin_alerts_recent_idx on public.admin_alerts (kind, user_id, created_at desc);

-- p_quiet: skip if the same person already caused the same alert this recently,
-- so a chatty conversation or an imported trade history is one alert.
create or replace function public.queue_admin_alert(p_kind text, p_user_id uuid, p_ref_id uuid, p_quiet interval)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if exists (
    select 1 from public.admin_alerts a
    where a.kind = p_kind and a.user_id = p_user_id and a.created_at > now() - p_quiet
  ) then
    return;
  end if;
  insert into public.admin_alerts (kind, user_id, ref_id) values (p_kind, p_user_id, p_ref_id);
  -- Carries nothing: the website reads the queue itself. Sent after commit.
  perform net.http_post(url := 'https://journal.bigmarkt.co/api/hooks/admin-alerts', body := '{}'::jsonb);
exception when others then
  raise warning 'queue_admin_alert: %', sqlerrm; -- never block what the person was doing
end;
$$;

create or replace function public.tg_admin_alert()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_table_name = 'support_messages' then
    if new.sender_role = 'user' then
      perform public.queue_admin_alert('support',
        (select c.user_id from public.support_conversations c where c.id = new.conversation_id),
        new.conversation_id, interval '5 minutes');
    end if;
  elsif tg_table_name = 'trades' then
    perform public.queue_admin_alert('trade', new.user_id, null, interval '1 hour');
  elsif tg_table_name = 'disputes' then
    perform public.queue_admin_alert('dispute', new.raised_by, new.id, interval '0');
  elsif tg_op = 'DELETE' then
    perform public.queue_admin_alert('account_deleted', null, null, interval '0');
  else
    perform public.queue_admin_alert('signup', new.id, null, interval '0');
  end if;
  return null;
end;
$$;

drop trigger if exists admin_alert on public.support_messages;
create trigger admin_alert after insert on public.support_messages for each row execute function public.tg_admin_alert();
drop trigger if exists admin_alert on public.trades;
create trigger admin_alert after insert on public.trades for each row execute function public.tg_admin_alert();
drop trigger if exists admin_alert on public.disputes;
create trigger admin_alert after insert on public.disputes for each row execute function public.tg_admin_alert();
drop trigger if exists admin_alert on public.profiles;
create trigger admin_alert after insert or delete on public.profiles for each row execute function public.tg_admin_alert();

-- Hands each alert to one sender. Unsent ones are offered again after 2 minutes,
-- and dropped after a day.
create or replace function public.claim_admin_alerts()
returns table (id bigint, kind text, ref_id uuid, username text, display_name text)
language sql volatile security definer set search_path = public
as $$
  with claimed as (
    update public.admin_alerts a set claimed_at = now()
    where a.id in (
      select b.id from public.admin_alerts b
      where b.sent_at is null
        and b.created_at > now() - interval '1 day'
        and (b.claimed_at is null or b.claimed_at < now() - interval '2 minutes')
      order by b.id limit 20
      for update skip locked
    )
    returning a.id, a.kind, a.ref_id, a.user_id
  )
  select c.id, c.kind, c.ref_id, p.username, coalesce(p.display_name, p.name)
  from claimed c left join public.profiles p on p.id = c.user_id
  order by c.id;
$$;

-- 2. Email -------------------------------------------------------------------

create table if not exists public.email_preferences (
  user_id       uuid        primary key references public.profiles(id) on delete cascade,
  token         uuid        not null unique default gen_random_uuid(), -- in the unsubscribe link
  announcements boolean     not null default true,
  updated_at    timestamptz not null default now()
);

create table if not exists public.announcement_emails (
  id         uuid        primary key default gen_random_uuid(),
  sent_by    uuid        references auth.users(id) on delete set null,
  title      text        not null,
  recipients int         not null check (recipients > 0),
  created_at timestamptz not null default now()
);

-- Who an admin email goes to: confirmed address, not banned, not unsubscribed.
-- Null means everyone.
create or replace function public.announcement_recipients(p_user_ids uuid[])
returns table (email text, token uuid)
language plpgsql volatile security definer set search_path = public
as $$
begin
  insert into public.email_preferences (user_id)
  select p.id from public.profiles p where p_user_ids is null or p.id = any (p_user_ids)
  on conflict do nothing;
  return query
  select u.email::text, e.token
  from auth.users u
  join public.profiles p on p.id = u.id
  join public.email_preferences e on e.user_id = u.id
  where (p_user_ids is null or u.id = any (p_user_ids))
    and u.email is not null
    and u.email_confirmed_at is not null
    and e.announcements
    and coalesce(p.is_banned, false) = false
  order by u.id;
end;
$$;

-- 3. Pop-up notifications ----------------------------------------------------

create table if not exists public.push_subscriptions (
  endpoint   text        primary key check (char_length(endpoint) <= 1000),
  user_id    uuid        not null references public.profiles(id) on delete cascade,
  p256dh     text        not null check (char_length(p256dh) <= 200),
  auth       text        not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- Server only ----------------------------------------------------------------

alter table public.admin_alerts        enable row level security;
alter table public.email_preferences   enable row level security;
alter table public.announcement_emails enable row level security;
alter table public.push_subscriptions  enable row level security;
revoke all on public.admin_alerts, public.email_preferences, public.announcement_emails, public.push_subscriptions
  from public, anon, authenticated;
grant select, insert, update, delete on public.admin_alerts, public.email_preferences, public.announcement_emails, public.push_subscriptions
  to service_role;

revoke all on function public.queue_admin_alert(text, uuid, uuid, interval) from public, anon, authenticated;
revoke all on function public.tg_admin_alert()                              from public, anon, authenticated;
revoke all on function public.claim_admin_alerts()                          from public, anon, authenticated;
revoke all on function public.announcement_recipients(uuid[])               from public, anon, authenticated;
grant execute on function public.claim_admin_alerts()             to service_role;
grant execute on function public.announcement_recipients(uuid[])  to service_role;
