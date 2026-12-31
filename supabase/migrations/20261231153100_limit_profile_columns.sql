-- Apply after the updated account and admin screens are live.
-- RLS still determines which rows are visible. Only public fields may be selected directly.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '10s';
revoke select on public.profiles from public, anon, authenticated;
revoke select (street, building, apartment, full_address, email)
  on public.profiles from public, anon, authenticated;
grant select (id, first_name, last_name, full_name, phone, avatar_url, city,
  district, role, is_verified, created_at, updated_at)
  on public.profiles to anon, authenticated;
notify pgrst, 'reload schema';
commit;
