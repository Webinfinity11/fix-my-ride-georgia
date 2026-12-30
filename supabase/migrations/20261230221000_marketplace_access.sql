-- Deploy the reaction totals client first. No existing records are rewritten.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '12s';

-- Only published catalogue entries, their reviews and public mechanic work.
alter policy "Anyone can view services" on public.mechanic_services
  to anon, authenticated using (
    is_active is true or mechanic_id = (select auth.uid()) or (select public.is_admin(auth.uid()))
  );
alter policy "Anyone can view service reviews" on public.service_reviews
  to anon, authenticated using (
    user_id = (select auth.uid()) or (select public.is_admin(auth.uid()))
    or exists (select 1 from public.mechanic_services s where s.id = service_reviews.service_id)
  );
alter policy "Anyone can view reviews" on public.reviews
  to anon, authenticated using (
    user_id = (select auth.uid()) or (select public.is_admin(auth.uid()))
    or exists (select 1 from public.mechanic_profiles m where m.id = reviews.mechanic_id)
  );
alter policy "Portfolio items are viewable by everyone" on public.portfolio_items
  to anon, authenticated using (
    mechanic_id = (select auth.uid()) or (select public.is_admin(auth.uid()))
    or exists (select 1 from public.mechanic_profiles m where m.id = portfolio_items.mechanic_id)
  );

-- Don't expose private booking links with public reviews.
revoke select on public.reviews, public.service_reviews from public, anon, authenticated;
grant select (id, mechanic_id, user_id, rating, comment, images, created_at, updated_at)
  on public.reviews to anon, authenticated;
grant select (id, service_id, user_id, rating, comment, images, created_at, updated_at)
  on public.service_reviews to anon, authenticated;

-- The fuel-prices function reads the raw cache with its server role.
drop policy if exists "fuel_prices_cache public read" on public.fuel_prices_cache;
revoke select on public.fuel_prices_cache from public, anon, authenticated;
alter policy "Anyone can view vote statistics" on public.fuel_votes
  to authenticated using (user_id = (select auth.uid()));
-- Keep the aggregate get_fuel_brand_stats API. Bind the personal RPC to its caller too.
create or replace function public.get_user_vote(p_user_id uuid)
returns table(brand_id uuid, brand_name text, voted_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select b.id, b.name, v.created_at from public.fuel_votes v
  join public.fuel_brands b on b.id = v.brand_id
  where v.user_id = p_user_id and p_user_id = (select auth.uid())
$$;
revoke execute on function public.get_user_vote(uuid) from public, anon;
grant execute on function public.get_user_vote(uuid) to authenticated;

-- community-action creates tags after validating the author. No direct client creation.
drop policy if exists "Authenticated users can create tags" on public.tags;
revoke insert on public.tags from public, anon, authenticated;
alter policy "Anyone can view post media" on public.post_media
  to anon, authenticated using (
    exists (select 1 from public.posts p where p.id = post_media.post_id and not p.is_deleted)
  );
alter policy "Anyone can view post tags" on public.post_tags
  to anon, authenticated using (
    exists (select 1 from public.posts p where p.id = post_tags.post_id and not p.is_deleted)
  );
alter policy "Anyone can view tags" on public.tags
  to anon, authenticated using (
    exists (select 1 from public.post_tags pt where pt.tag_id = tags.id)
  );
alter policy "Anyone can view likes" on public.post_likes
  to authenticated using (user_id = (select auth.uid()));
alter policy "Anyone can view reactions" on public.reactions
  to authenticated using (user_id = (select auth.uid()));

-- Return totals only for visible posts. Never return another visitor's identifiers.
create or replace function public.get_reaction_counts(p_post_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(r.reaction_type, r.n), '{}'::jsonb)
  from (
    select a.reaction_type, count(*) as n from public.reactions a
    join public.posts p on p.id = a.post_id
    where a.post_id = p_post_id and not p.is_deleted group by a.reaction_type
  ) r
$$;
create or replace function public.visible_post_like_count(p_post_id uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from public.post_likes l join public.posts p on p.id = l.post_id
  where l.post_id = p_post_id and not p.is_deleted
$$;
revoke execute on function public.visible_post_like_count(uuid), public.get_reaction_counts(uuid) from public;
grant execute on function public.visible_post_like_count(uuid), public.get_reaction_counts(uuid) to anon, authenticated, service_role;

-- Keep the detail RPC under caller RLS, including its existing view counter.
create or replace function public.get_post_details(post_uuid uuid)
returns table(post_id uuid, author_id uuid, author_name text, author_avatar text,
  content text, media_url text, media_type text, thumbnail_url text, tags jsonb,
  like_count bigint, comment_count bigint, is_liked boolean, is_saved boolean,
  created_at timestamptz, view_count integer)
language plpgsql security invoker set search_path = '' as $$
begin
  update public.posts p set view_count = p.view_count + 1 where p.id = post_uuid;
  return query
  select p.id, p.author_id, coalesce(prof.first_name || ' ' || prof.last_name, 'User'), prof.avatar_url,
    p.content, pm.media_url, pm.media_type, pm.thumbnail_url,
    coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'slug',t.slug))
      from public.post_tags pt join public.tags t on pt.tag_id = t.id where pt.post_id = p.id), '[]'::jsonb),
    public.visible_post_like_count(p.id),
    (select count(*) from public.comments c where c.post_id = p.id and not c.is_deleted),
    exists(select 1 from public.post_likes l where l.post_id = p.id and l.user_id = auth.uid()),
    exists(select 1 from public.post_saves s where s.post_id = p.id and s.user_id = auth.uid()),
    p.created_at, p.view_count
  from public.posts p join public.profiles prof on p.author_id = prof.id
  left join public.post_media pm on p.id = pm.post_id
  where p.id = post_uuid and not p.is_deleted;
end
$$;

-- Clients may submit form fields only. IDs, timestamps and assignments stay server-owned.
revoke insert on public.contact_messages, public.auto_leads, public.evacuation_requests,
  public.parts_orders from public, anon, authenticated;
grant insert (user_id, name, email, topic, subject, message)
  on public.contact_messages to authenticated;
grant insert (full_name, phone, comment, lead_type, status)
  on public.auto_leads to anon, authenticated;
grant insert (full_name, phone, description)
  on public.evacuation_requests to anon, authenticated;
grant insert (full_name, phone, car_brand, car_model, car_year, engine_volume, part_name, part_description)
  on public.parts_orders to anon, authenticated;

alter policy "Authenticated users can create contact messages" on public.contact_messages
  to authenticated with check (
    user_id = (select auth.uid()) and status = 'unread' and assigned_to is null
    and length(btrim(message)) between 1 and 12000
    and length(email) between 3 and 320 and length(name) between 1 and 200
    and coalesce(length(subject),0) <= 500 and coalesce(length(topic),0) <= 200
  );
alter policy "Anyone can insert leads" on public.auto_leads
  to anon, authenticated with check (
    status = 'new' and lead_type in ('leasing','dealers','insurance','service','drive','laundry','vacancy')
    and length(btrim(full_name)) between 2 and 200 and coalesce(length(comment),0) <= 10000
    and length(phone) <= 20 and length(regexp_replace(phone,'[^0-9]','','g')) between 9 and 15
  );
alter policy "Anyone can insert evacuation requests" on public.evacuation_requests
  to anon, authenticated with check (
    status = 'new' and length(btrim(full_name)) between 1 and 200
    and length(phone) <= 40 and length(regexp_replace(phone,'[^0-9]','','g')) between 7 and 15
    and coalesce(length(description),0) <= 10000
  );
alter policy "Anyone can insert parts orders" on public.parts_orders
  to anon, authenticated with check (
    status = 'new' and length(btrim(full_name)) between 1 and 200
    and length(phone) <= 40 and length(regexp_replace(phone,'[^0-9]','','g')) between 7 and 15
    and length(btrim(part_name)) between 1 and 500 and length(btrim(car_model)) between 1 and 200
    and coalesce(length(car_brand),0) <= 200 and coalesce(length(car_year),0) <= 32
    and coalesce(length(engine_volume),0) <= 64 and coalesce(length(part_description),0) <= 10000
  );

-- Guest events remain write-only. The browser cannot supply timestamps, IDs or IPs.
revoke insert on public.service_views, public.service_phone_views,
  public.mechanic_profile_views, public.mechanic_phone_views, public.banner_analytics,
  public.visit_sources, public.search_logs from public, anon, authenticated;
grant insert (service_id, viewer_id, user_agent) on public.service_views, public.service_phone_views to anon, authenticated;
grant insert (mechanic_id, viewer_id, user_agent) on public.mechanic_profile_views, public.mechanic_phone_views to anon, authenticated;
grant insert (banner_id, event_type) on public.banner_analytics to anon, authenticated;
grant insert (source) on public.visit_sources to anon, authenticated;
grant insert (query, source, viewer_id) on public.search_logs to anon, authenticated;

alter policy "Anyone can insert service views" on public.service_views
  to anon, authenticated with check (
    viewer_id is not distinct from (select auth.uid()) and coalesce(length(user_agent),0) <= 2048
    and exists (select 1 from public.mechanic_services s where s.id = service_views.service_id and s.is_active)
  );
alter policy "Anyone can insert phone views" on public.service_phone_views
  to anon, authenticated with check (
    viewer_id is not distinct from (select auth.uid()) and coalesce(length(user_agent),0) <= 2048
    and exists (select 1 from public.mechanic_services s where s.id = service_phone_views.service_id and s.is_active)
  );
alter policy "Anyone can insert profile views" on public.mechanic_profile_views
  to anon, authenticated with check (
    viewer_id is not distinct from (select auth.uid()) and viewer_id is distinct from mechanic_id
    and coalesce(length(user_agent),0) <= 2048
    and exists (select 1 from public.mechanic_profiles m where m.id = mechanic_profile_views.mechanic_id)
  );
alter policy "Anyone can insert mechanic phone views" on public.mechanic_phone_views
  to anon, authenticated with check (
    viewer_id is not distinct from (select auth.uid()) and viewer_id is distinct from mechanic_id
    and coalesce(length(user_agent),0) <= 2048
    and exists (select 1 from public.mechanic_profiles m where m.id = mechanic_phone_views.mechanic_id)
  );
alter policy "Anyone can track banner events" on public.banner_analytics
  to anon, authenticated with check (
    event_type in ('impression','click')
    and exists (select 1 from public.site_banners b where b.id = banner_analytics.banner_id and b.is_active)
  );
alter policy "anyone records a visit source" on public.visit_sources
  to anon, authenticated with check (
    source in ('google','facebook','instagram','tiktok','youtube','direct','other')
  );
alter policy "Anyone can insert search logs" on public.search_logs
  to anon, authenticated with check (
    viewer_id is not distinct from (select auth.uid()) and length(btrim(query)) between 2 and 500
    and (source is null or source in ('home','services','mechanics','category','service-search'))
  );
commit;
