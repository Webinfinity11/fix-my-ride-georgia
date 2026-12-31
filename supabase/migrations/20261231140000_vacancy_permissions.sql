-- Keep the existing public, owner and admin reads and the admin ALL policy.
-- Dashboard writes require both ownership and the current profile role.
begin;
set local lock_timeout = '2s';
set local statement_timeout = '10s';

alter policy "Mechanics can create vacancies" on public.mechanic_vacancies
  to authenticated
  with check (
    mechanic_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'mechanic')
  );

alter policy "Mechanics can update their vacancies" on public.mechanic_vacancies
  to authenticated
  using (
    mechanic_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'mechanic')
  )
  with check (
    mechanic_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'mechanic')
  );

alter policy "Mechanics can delete their vacancies" on public.mechanic_vacancies
  to authenticated
  using (
    mechanic_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'mechanic')
  );

revoke insert, update, delete on public.mechanic_vacancies from public, anon;
-- TRUNCATE does not apply row policies. No client needs table-wide deletion.
revoke truncate on public.mechanic_vacancies from public, anon, authenticated;
commit;
