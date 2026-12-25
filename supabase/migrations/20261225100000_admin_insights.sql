-- Admin analytics: who performs, what is in demand, what sells.

-- Where a visit came from. Only a label is stored, nothing about the person.
create table if not exists public.visit_sources (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  source text not null check (source in ('google', 'facebook', 'instagram', 'tiktok', 'youtube', 'direct', 'other'))
);
create index if not exists visit_sources_created_at on public.visit_sources (created_at);
alter table public.visit_sources enable row level security;
revoke all on public.visit_sources from public, anon, authenticated;
grant insert (source) on public.visit_sources to anon, authenticated;
drop policy if exists "anyone records a visit source" on public.visit_sources;
create policy "anyone records a visit source" on public.visit_sources for insert to anon, authenticated with check (true);

-- When VIP was switched on, so that before and after can be compared.
create table if not exists public.vip_activations (
  id bigint generated always as identity primary key,
  service_id bigint not null references public.mechanic_services(id) on delete cascade,
  started_at timestamptz not null default now()
);
alter table public.vip_activations enable row level security;
revoke all on public.vip_activations from public, anon, authenticated;

create or replace function public.log_vip_activation()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.is_vip_active and old.is_vip_active is distinct from true then
    begin
      insert into public.vip_activations(service_id) values (new.id);
    exception when others then
      -- The log must never stop a service from being saved.
      raise warning 'vip activation not logged: %', sqlerrm;
    end;
  end if;
  return new;
end;
$$;
drop trigger if exists log_vip_activation on public.mechanic_services;
create trigger log_vip_activation after update of is_vip_active on public.mechanic_services
  for each row execute function public.log_vip_activation();

create or replace function public.get_admin_insights(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_start timestamptz := p_from::timestamp at time zone 'Asia/Tbilisi';
  v_end timestamptz := least((p_to + 1)::timestamp at time zone 'Asia/Tbilisi', now());
  v_result jsonb;
begin
  if not coalesce(public.is_admin(auth.uid()), false) then
    raise insufficient_privilege using message = 'Administrator access required';
  end if;
  if p_from is null or p_to is null or p_to - p_from not between 0 and 399 then
    raise exception 'Period must be between 1 and 400 days';
  end if;

  -- The same rules for automated traffic as get_admin_overview.
  with raw as (
    select 'sv' as kind, created_at, service_id, null::text as mechanic, 's' || service_id as target, coalesce(user_agent, '') as agent, viewer_id from service_views
      where created_at >= v_start and created_at < v_end
    union all
    select 'sc', created_at, service_id, null, 's' || service_id, coalesce(user_agent, ''), viewer_id from service_phone_views
      where created_at >= v_start and created_at < v_end
    union all
    select 'pv', created_at, null, mechanic_id::text, 'm' || mechanic_id, coalesce(user_agent, ''), viewer_id from mechanic_profile_views
      where created_at >= v_start and created_at < v_end
    union all
    select 'mc', created_at, null, mechanic_id::text, 'm' || mechanic_id, coalesce(user_agent, ''), viewer_id from mechanic_phone_views
      where created_at >= v_start and created_at < v_end
  ),
  bursts as (
    select agent, date_bin('10 minutes', created_at, timestamptz '2026-01-01 00:00+00') as bucket
    from raw where viewer_id is null group by 1, 2 having count(distinct target) >= 25
  ),
  sweepers as (
    select agent from raw where viewer_id is null and agent <> '' group by agent
    having count(*) filter (where kind in ('sv', 'pv')) >= 500
      and count(*) filter (where kind in ('sc', 'mc')) * 100 < count(*) filter (where kind in ('sv', 'pv'))
  ),
  harvest_days as (
    select agent, (created_at at time zone 'Asia/Tbilisi')::date as local_day
    from raw where viewer_id is null group by 1, 2
    having count(distinct target) filter (where kind in ('sc', 'mc')) >= 50
      and count(*) filter (where kind in ('sc', 'mc')) > count(*) filter (where kind in ('sv', 'pv'))
  ),
  events as (
    select r.kind, r.created_at, r.service_id, coalesce(r.mechanic, s.mechanic_id::text) as mechanic
    from raw r
    left join mechanic_services s on s.id = r.service_id
    left join bursts b on b.agent = r.agent and b.bucket = date_bin('10 minutes', r.created_at, timestamptz '2026-01-01 00:00+00')
    left join sweepers w on w.agent = r.agent
    left join harvest_days h on h.agent = r.agent and h.local_day = (r.created_at at time zone 'Asia/Tbilisi')::date
    where not (r.viewer_id is null and (b.agent is not null or w.agent is not null or h.agent is not null))
  ),
  per_service as (
    select s.id, s.category_id, s.city, s.mechanic_id, coalesce(s.is_vip_active, false) as vip,
      coalesce(cardinality(s.photos), 0) > 0 as has_photo,
      s.price_from is not null or s.price_to is not null as has_price,
      coalesce(btrim(s.address), '') <> '' as has_address,
      s.latitude is not null and s.longitude is not null as has_map,
      count(e.kind) filter (where e.kind = 'sv') as views,
      count(e.kind) filter (where e.kind = 'sc') as clicks
    from mechanic_services s left join events e on e.service_id = s.id
    where s.is_active
    group by s.id
  ),
  mechanic_events as (
    select mechanic,
      count(*) filter (where kind in ('sv', 'pv')) as views,
      count(*) filter (where kind in ('sc', 'mc')) as clicks
    from events where mechanic is not null group by mechanic
  ),
  mechanic_bookings as (
    select mechanic_id::text as mechanic, count(*) as bookings from bookings
    where created_at >= v_start and created_at < v_end group by 1
  ),
  mechanics as (
    select p.id, btrim(concat_ws(' ', p.first_name, p.last_name)) as name, p.phone,
      (select count(*) from per_service x where x.mechanic_id = p.id) as services,
      coalesce(e.views, 0) as views, coalesce(e.clicks, 0) as clicks, coalesce(b.bookings, 0) as bookings
    from profiles p
    left join mechanic_events e on e.mechanic = p.id::text
    left join mechanic_bookings b on b.mechanic = p.id::text
    where e.mechanic is not null or b.mechanic is not null
    order by clicks desc, bookings desc, views desc limit 30
  ),
  demand as (
    select c.name as category, coalesce(nullif(btrim(x.city), ''), '-') as city,
      sum(x.views) as views, sum(x.clicks) as clicks,
      count(*) as services, count(distinct x.mechanic_id) as mechanics
    from per_service x join service_categories c on c.id = x.category_id
    group by 1, 2
    having sum(x.clicks) > 0
    order by sum(x.clicks)::numeric / count(distinct x.mechanic_id) desc, sum(x.clicks) desc limit 20
  ),
  terms as (
    select lower(btrim(query)) as name, count(*) as n from search_logs
    where created_at >= v_start and created_at < v_end and length(btrim(query)) >= 2
    group by 1 order by 2 desc limit 300
  ),
  unmatched as (
    select t.name, t.n from terms t
    where not exists (
      select 1 from mechanic_services s left join service_categories c on c.id = s.category_id
      where s.is_active and strpos(lower(concat_ws(' ', s.name, s.description, c.name)), t.name) > 0
    )
    order by t.n desc, t.name limit 25
  ),
  completeness as (
    select f.key, f.has, count(*) as services, sum(x.views) as views, sum(x.clicks) as clicks
    from per_service x
    cross join lateral (values ('photo', x.has_photo), ('price', x.has_price), ('address', x.has_address), ('map', x.has_map)) f(key, has)
    group by 1, 2
  ),
  vip_now as (
    select vip, count(*) as services, sum(views) as views, sum(clicks) as clicks from per_service
    where category_id in (select category_id from per_service where vip)
    group by vip
  ),
  vip_changes as (
    select s.id, s.name, a.started_at,
      least(14, greatest(extract(epoch from now() - a.started_at) / 86400, 0))::numeric(5, 1) as days_after,
      (select count(*) from service_views v where v.service_id = s.id and v.created_at >= a.started_at - interval '14 days' and v.created_at < a.started_at) as views_before,
      (select count(*) from service_phone_views v where v.service_id = s.id and v.created_at >= a.started_at - interval '14 days' and v.created_at < a.started_at) as clicks_before,
      (select count(*) from service_views v where v.service_id = s.id and v.created_at >= a.started_at and v.created_at < a.started_at + interval '14 days') as views_after,
      (select count(*) from service_phone_views v where v.service_id = s.id and v.created_at >= a.started_at and v.created_at < a.started_at + interval '14 days') as clicks_after
    from vip_activations a join mechanic_services s on s.id = a.service_id
    order by a.started_at desc limit 20
  )
  select jsonb_build_object(
    'mechanics', coalesce((select jsonb_agg(to_jsonb(m) order by clicks desc, bookings desc, views desc) from mechanics m), '[]'::jsonb),
    'demand', coalesce((select jsonb_agg(to_jsonb(d) order by clicks::numeric / mechanics desc, clicks desc) from demand d), '[]'::jsonb),
    'unmatched', coalesce((select jsonb_agg(to_jsonb(u) order by n desc, name) from unmatched u), '[]'::jsonb),
    'completeness', coalesce((select jsonb_agg(to_jsonb(c)) from completeness c), '[]'::jsonb),
    'vip_now', coalesce((select jsonb_agg(to_jsonb(v)) from vip_now v), '[]'::jsonb),
    'vip_changes', coalesce((select jsonb_agg(to_jsonb(v) order by started_at desc) from vip_changes v), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('source', source, 'n', n) order by n desc) from (
      select source, count(*) as n from visit_sources where created_at >= v_start and created_at < v_end group by source) s), '[]'::jsonb),
    'weekdays', (select jsonb_agg(jsonb_build_object('views', coalesce(w.views, 0), 'clicks', coalesce(w.clicks, 0)) order by d)
      from generate_series(1, 7) d left join (
        select extract(isodow from created_at at time zone 'Asia/Tbilisi')::integer as dow,
          count(*) filter (where kind in ('sv', 'pv')) as views, count(*) filter (where kind in ('sc', 'mc')) as clicks
        from events group by 1) w on w.dow = d),
    'hours', (select jsonb_agg(coalesce(c.n, 0) order by h) from generate_series(0, 23) h
      left join (select extract(hour from created_at at time zone 'Asia/Tbilisi')::integer as hour, count(*) as n
        from events where kind in ('sc', 'mc') group by 1) c on c.hour = h)
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.get_admin_insights(date, date) from public, anon;
grant execute on function public.get_admin_insights(date, date) to authenticated;
