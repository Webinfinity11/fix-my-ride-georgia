-- Short notes of administrators on incoming requests (the inbox page).
begin;

create table if not exists public.admin_notes (
  source text not null check (source in ('vip', 'driver', 'request', 'lead', 'parts', 'evacuator')),
  item_id text not null,
  note text not null check (length(note) between 1 and 1000),
  updated_at timestamptz not null default now(),
  primary key (source, item_id)
);
alter table public.admin_notes enable row level security;
drop policy if exists "admins manage notes" on public.admin_notes;
create policy "admins manage notes" on public.admin_notes for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
revoke all on public.admin_notes from anon, authenticated;
grant select, insert, update, delete on public.admin_notes to authenticated;

commit;
