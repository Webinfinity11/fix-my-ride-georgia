-- Deploy these readers before the client. Neither accepts a caller identity.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '10s';

create or replace function public.my_account_profile()
returns table (
  id uuid, first_name text, last_name text, full_name text, email text,
  phone text, avatar_url text, city text, district text, street text,
  building text, apartment text, full_address text, role public.user_role,
  is_verified boolean, created_at timestamptz, updated_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.first_name, p.last_name, p.full_name, p.email, p.phone,
    p.avatar_url, p.city, p.district, p.street, p.building, p.apartment,
    p.full_address, p.role, p.is_verified, p.created_at, p.updated_at
  from public.profiles p where p.id = (select auth.uid())
$$;

-- Admin tools need account contacts, never the household address.
create or replace function public.admin_profile_contacts(p_ids uuid[] default null)
returns table (
  id uuid, first_name text, last_name text, email text, phone text,
  city text, district text, role public.user_role, is_verified boolean, created_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.first_name, p.last_name, p.email, p.phone, p.city,
    p.district, p.role, p.is_verified, p.created_at
  from public.profiles p
  where exists (
    select 1 from public.profiles a where a.id = (select auth.uid()) and a.role = 'admin'
  ) and (p_ids is null or p.id = any(p_ids))
$$;

revoke all on function public.my_account_profile(), public.admin_profile_contacts(uuid[]) from public, anon;
grant execute on function public.my_account_profile(), public.admin_profile_contacts(uuid[]) to authenticated;
notify pgrst, 'reload schema';
commit;
