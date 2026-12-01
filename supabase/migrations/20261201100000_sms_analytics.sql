-- SMS reporting for administrators: delivery status, parts, balance and link
-- clicks. Sends nothing and schedules nothing: see docs/sms-analytics.md.
-- Apply this BEFORE deploying the updated SMS functions.
begin;

alter table public.sms_log
  add column if not exists parts integer,
  add column if not exists delivery_status text check (delivery_status in ('pending', 'delivered', 'undelivered', 'unknown')),
  add column if not exists delivery_checked_at timestamptz,
  add column if not exists code text unique,
  add column if not exists clicked_at timestamptz,
  add column if not exists click_count integer not null default 0;

alter table public.sms_campaign_log
  add column if not exists mechanic_id uuid,
  add column if not exists content text,
  add column if not exists provider_message_id text,
  add column if not exists parts integer,
  add column if not exists delivery_status text check (delivery_status in ('pending', 'delivered', 'undelivered', 'unknown')),
  add column if not exists delivery_checked_at timestamptz,
  add column if not exists code text unique,
  add column if not exists clicked_at timestamptz,
  add column if not exists click_count integer not null default 0;

create table if not exists public.sms_balance (
  id bigint generated always as identity primary key,
  checked_at timestamptz not null default now(),
  balance numeric not null,
  overdraft numeric not null default 0
);
alter table public.sms_balance enable row level security;
revoke all on public.sms_balance from anon, authenticated;
grant select, insert, delete on public.sms_balance to service_role;

-- Lari per SMS part, VAT included. Change it here when the tariff changes.
create or replace function public.sms_part_price() returns numeric
language sql immutable as $$ select 0.025::numeric $$;

create or replace function public.sms_national(p_phone text) returns text
language sql immutable as $$
  select regexp_replace(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), '^(995|0)(5[0-9]{8})$', '\2')
$$;

-- Every SMS of both logs in one shape. Read only through the functions below.
create or replace view public.sms_all as
with owners as (
  select distinct on (public.sms_national(phone)) public.sms_national(phone) as phone, id
  from public.profiles order by public.sms_national(phone), id
),
sms as (
  select 'stats'::text as kind, l.created_at, l.phone, l.mechanic_id, l.content, l.status, l.error,
    l.provider_message_id, l.parts, l.delivery_status, l.code, l.clicked_at
  from public.sms_log l
  union all
  select case when l.campaign like 'vip-expiry-%' then 'vip_expiry' when l.campaign like 'request-%' then 'request' else 'promo' end,
    l.created_at, l.phone, l.mechanic_id, l.content, l.status, l.error,
    l.provider_message_id, l.parts, l.delivery_status, l.code, l.clicked_at
  from public.sms_campaign_log l
)
select s.kind, s.created_at, (s.created_at at time zone 'Asia/Tbilisi')::date as day, s.phone,
  coalesce(s.mechanic_id, o.id) as mechanic_id,
  nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), '') as name,
  s.content, s.status, s.error, s.delivery_status, s.provider_message_id, s.code, s.clicked_at,
  -- Only accepted messages are billed. Older rows have no stored part count.
  case when s.status = 'sent' then coalesce(s.parts,
    case when length(coalesce(s.content, '')) <= 70 then 1 else ceil(length(s.content) / 67.0)::integer end)
  else 0 end as parts
from sms s
left join owners o on s.mechanic_id is null and o.phone = s.phone
left join public.profiles p on p.id = coalesce(s.mechanic_id, o.id);
revoke all on public.sms_all from public, anon, authenticated;

create or replace function public.require_sms_admin() returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not coalesce(public.is_admin(auth.uid()), false) then
    raise insufficient_privilege using message = 'Administrator access required';
  end if;
end;
$$;
revoke all on function public.require_sms_admin() from public, anon, authenticated;

create or replace function public.get_sms_overview(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_result jsonb;
  v_today date := (now() at time zone 'Asia/Tbilisi')::date;
begin
  perform require_sms_admin();

  with period as (select * from sms_all where day between p_from and p_to),
  by_kind as (
    select kind,
      count(*) as total,
      count(*) filter (where status = 'sent') as sent,
      count(*) filter (where status = 'failed') as failed,
      count(*) filter (where status in ('unknown', 'pending')) as unclear,
      count(*) filter (where delivery_status = 'delivered') as delivered,
      count(*) filter (where delivery_status = 'undelivered') as undelivered,
      coalesce(sum(parts), 0) as parts,
      count(*) filter (where status = 'sent' and code is not null) as linked,
      count(*) filter (where clicked_at is not null) as clicked
    from period group by kind
  ),
  daily as (
    select d::date as day,
      count(s.kind) filter (where s.status = 'sent') as sent,
      count(s.kind) filter (where s.status <> 'sent') as problems,
      count(s.clicked_at) as clicked
    from generate_series(p_from, p_to, interval '1 day') d
    left join period s on s.day = d::date
    group by 1
  )
  select jsonb_build_object(
    'by_kind', coalesce((select jsonb_agg(to_jsonb(k) order by k.total desc) from by_kind k), '[]'::jsonb),
    'daily', coalesce((select jsonb_agg(to_jsonb(d) order by d.day) from daily d), '[]'::jsonb),
    'price', sms_part_price(),
    'balance', (select jsonb_build_object('balance', b.balance, 'overdraft', b.overdraft, 'checked_at', b.checked_at)
      from sms_balance b order by b.checked_at desc limit 1),
    'spend_7d', (select coalesce(sum(parts), 0) * sms_part_price() from sms_all where day >= v_today - 7 and day < v_today),
    'today', jsonb_build_object(
      'stats', (select count(*) from sms_log where sent_on = v_today),
      'problems', (select count(*) from sms_all where day = v_today and status <> 'sent'),
      'total', (select count(*) from sms_all where day = v_today),
      'hour', extract(hour from now() at time zone 'Asia/Tbilisi'))
  ) into v_result;
  return v_result;
end;
$$;

-- p_status: sent, failed, unclear, delivered, undelivered or clicked.
create or replace function public.get_sms_log(
  p_from date, p_to date, p_kind text default null, p_status text default null,
  p_search text default null, p_limit integer default 50, p_offset integer default 0)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_result jsonb;
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform require_sms_admin();

  with found as (
    select * from sms_all s
    where s.day between p_from and p_to
      and (p_kind is null or s.kind = p_kind)
      and (p_status is null
        or (p_status = 'sent' and s.status = 'sent')
        or (p_status = 'failed' and s.status = 'failed')
        or (p_status = 'unclear' and s.status in ('unknown', 'pending'))
        or (p_status in ('delivered', 'undelivered') and s.delivery_status = p_status)
        or (p_status = 'clicked' and s.clicked_at is not null))
      and (v_search is null or strpos(s.phone, v_search) > 0 or strpos(lower(coalesce(s.name, '')), lower(v_search)) > 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from found),
    'rows', coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc, r.phone) from (
      select kind, created_at, phone, name, content, status, error, delivery_status, parts, code is not null as linked, clicked_at
      from found order by created_at desc, phone
      limit least(greatest(p_limit, 1), 5000) offset greatest(p_offset, 0)) r), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;

-- One row per number: what it received, whether it opens the links, and whether
-- a VIP request followed within 7 days (a coincidence in time, not a proven cause).
create or replace function public.get_sms_recipients(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_result jsonb;
begin
  perform require_sms_admin();

  with period as (
    select s.*, exists (select 1 from vip_requests v where v.mechanic_id = s.mechanic_id
        and v.requested_at >= s.created_at and v.requested_at < s.created_at + interval '7 days') as vip_after
    from sms_all s where s.day between p_from and p_to and s.status = 'sent'
  ),
  people as (
    select phone, max(name) as name, count(*) as sms,
      count(*) filter (where delivery_status = 'delivered') as delivered,
      count(*) filter (where delivery_status = 'undelivered') as undelivered,
      count(code) as linked, count(clicked_at) as clicked,
      max(created_at) as last_sent, bool_or(vip_after) as vip_after,
      exists (select 1 from sms_opt_outs o where o.phone = period.phone) as opted_out
    from period group by phone
  )
  select coalesce(jsonb_agg(to_jsonb(p) order by p.clicked desc, p.sms desc, p.phone), '[]'::jsonb)
  into v_result from people p;
  return v_result;
end;
$$;

revoke all on function public.get_sms_overview(date, date) from public, anon;
revoke all on function public.get_sms_log(date, date, text, text, text, integer, integer) from public, anon;
revoke all on function public.get_sms_recipients(date, date) from public, anon;
grant execute on function public.get_sms_overview(date, date) to authenticated;
grant execute on function public.get_sms_log(date, date, text, text, text, integer, integer) to authenticated;
grant execute on function public.get_sms_recipients(date, date) to authenticated;

-- The personal link of an SMS (fixup.ge/s/<code>): remember the first opening
-- and say where to go.
create or replace function public.record_sms_click(p_code text)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_mechanic uuid;
  v_display integer;
begin
  if p_code is null or p_code !~ '^[0-9A-Za-z]{6}$' then return null; end if;

  update sms_log set clicked_at = coalesce(clicked_at, now()), click_count = click_count + 1
    where code = p_code returning mechanic_id into v_mechanic;
  if found then
    select display_id into v_display from mechanic_profiles where id = v_mechanic;
    return jsonb_build_object('path', coalesce('/mechanic/' || v_display, '/'), 'mechanic_id', v_mechanic);
  end if;

  update sms_campaign_log set clicked_at = coalesce(clicked_at, now()), click_count = click_count + 1
    where code = p_code;
  if found then return jsonb_build_object('path', '/vip', 'mechanic_id', null); end if;
  return null;
end;
$$;
revoke all on function public.record_sms_click(text) from public;
grant execute on function public.record_sms_click(text) to anon, authenticated;

commit;
