-- 0087_user_activity.sql
-- When people use BigMarkt and from what, for the admin Users page: one row per
-- person, day and device, holding the latest IP and country. No pages, no
-- content. auth.sessions can't answer this, because web logins go through our
-- server and record the server's IP and device.
--
-- Nobody reads or writes the table directly (RLS on, no policies, no grants):
--   website  -> record_user_activity(), service role only
--   app      -> record_my_activity(), always the caller's own row
--   admins   -> admin_user_activity(), admin_user_activity_days()
-- Rows go with the profile, and the daily cleanup cron deletes them after 90
-- days (the privacy policy says so; change both together).
-- Applied MANUALLY in the Supabase SQL Editor (never `supabase db push`).

create table if not exists public.user_activity (
  user_id    uuid        not null references public.profiles(id) on delete cascade,
  day        date        not null,
  device     text        not null check (char_length(device) between 1 and 40),
  ip         inet,
  country    text        check (country ~ '^[A-Z]{2}$'),
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  primary key (user_id, day, device)
);
create index if not exists user_activity_day_idx on public.user_activity (day);

alter table public.user_activity enable row level security;
revoke all on public.user_activity from public, anon, authenticated;
grant select, insert, update, delete on public.user_activity to service_role;

create or replace function public.record_user_activity(
  p_user_id uuid, p_device text, p_ip text, p_country text
) returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_ip      inet;
  v_country text := upper(p_country);
begin
  begin
    v_ip := nullif(trim(p_ip), '')::inet;
  exception when others then
    v_ip := null; -- a malformed address must not lose the visit
  end;
  -- XX and T1 are Cloudflare's "unknown" and Tor.
  if v_country !~ '^[A-Z]{2}$' or v_country = 'XX' then v_country := null; end if;

  insert into public.user_activity as a (user_id, day, device, ip, country)
  values (p_user_id, (now() at time zone 'utc')::date, left(p_device, 40), v_ip, v_country)
  on conflict (user_id, day, device) do update
    set last_seen = now(),
        ip        = coalesce(excluded.ip, a.ip),
        country   = coalesce(excluded.country, a.country);
exception when foreign_key_violation then
  null; -- account deleted while still signed in
end;
$$;

create or replace function public.record_my_activity(p_app text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  h json := nullif(current_setting('request.headers', true), '')::json;
begin
  if auth.uid() is null then return; end if;
  if p_app not in ('android', 'iphone') then
    raise exception 'unknown app' using errcode = '22023';
  end if;
  perform public.record_user_activity(
    auth.uid(),
    case p_app when 'android' then 'Android app' else 'iPhone app' end,
    coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1)),
    h->>'cf-ipcountry'
  );
end;
$$;

create or replace function public.admin_user_activity(p_user_ids uuid[])
returns table (
  user_id uuid, last_login timestamptz, last_active timestamptz,
  device text, ip text, country text
)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
  select u.id, u.last_sign_in_at, a.last_seen, a.device, host(a.ip), a.country
  from auth.users u
  left join lateral (
    select x.last_seen, x.device, x.ip, x.country
    from public.user_activity x
    where x.user_id = u.id
    order by x.last_seen desc
    limit 1
  ) a on true
  where u.id = any (p_user_ids);
end;
$$;

create or replace function public.admin_user_activity_days(p_user_id uuid)
returns table (
  day date, device text, ip text, country text,
  first_seen timestamptz, last_seen timestamptz
)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
  select x.day, x.device, host(x.ip), x.country, x.first_seen, x.last_seen
  from public.user_activity x
  where x.user_id = p_user_id
  order by x.last_seen desc
  limit 200;
end;
$$;

-- Supabase grants EXECUTE to anon and authenticated by default, so name them.
revoke all on function public.record_user_activity(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.record_my_activity(text)                     from public, anon;
revoke all on function public.admin_user_activity(uuid[])                  from public, anon;
revoke all on function public.admin_user_activity_days(uuid)               from public, anon;
grant execute on function public.record_user_activity(uuid, text, text, text) to service_role;
grant execute on function public.record_my_activity(text)                     to authenticated;
grant execute on function public.admin_user_activity(uuid[])                  to authenticated;
grant execute on function public.admin_user_activity_days(uuid)               to authenticated;
