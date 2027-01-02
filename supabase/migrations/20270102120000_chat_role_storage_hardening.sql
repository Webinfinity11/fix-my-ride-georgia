-- Security hardening: chat membership, message writes, profile roles, chat file uploads.
--
-- The live policy set on the chat tables has been rewritten many times, so this
-- migration adds RESTRICTIVE policies. They are combined with AND on top of
-- whatever permissive policies exist and therefore close the gaps without
-- depending on the exact names that are live.

-- 1. Who may add a participant to a room ------------------------------------
-- Before: any signed-in user could insert themselves into any room (including
-- someone else's direct chat) and then read and write the whole conversation.
create or replace function public.chat_can_add_participant(p_room_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
    or exists (
      select 1 from chat_rooms r
      where r.id = p_room_id and (
        -- the creator sets up their own room: themselves, and the peer of a direct chat
        (r.created_by = auth.uid() and (p_user_id = auth.uid() or r.type = 'direct'))
        -- anyone may join a public channel, but only as themselves
        or (p_user_id = auth.uid() and r.type = 'channel' and r.is_public = true)
      )
    )
  );
$$;

revoke all on function public.chat_can_add_participant(uuid, uuid) from public, anon;
grant execute on function public.chat_can_add_participant(uuid, uuid) to authenticated;

drop policy if exists "chat_participants_insert_guard" on public.chat_participants;
create policy "chat_participants_insert_guard" on public.chat_participants
  as restrictive for insert to authenticated
  with check (public.chat_can_add_participant(room_id, user_id));

-- 2. Who may write a message -------------------------------------------------
-- Before: "own_messages_insert" only checked sender_id, and another policy
-- accepted every direct room, so a user could post into chats they are not in.
create or replace function public.chat_can_post(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
    or exists (select 1 from chat_participants p where p.room_id = p_room_id and p.user_id = auth.uid())
    or exists (select 1 from chat_rooms r where r.id = p_room_id and r.type = 'channel' and r.is_public = true)
  );
$$;

revoke all on function public.chat_can_post(uuid) from public, anon;
grant execute on function public.chat_can_post(uuid) to authenticated;

drop policy if exists "messages_insert_guard" on public.messages;
create policy "messages_insert_guard" on public.messages
  as restrictive for insert to authenticated
  with check (sender_id = auth.uid() and public.chat_can_post(room_id));

-- 3. Direct chats are never public -------------------------------------------
-- A direct room flagged public is listed to anonymous visitors.
create or replace function public.chat_rooms_direct_is_private()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.type = 'direct' then
    new.is_public := false;
  end if;
  return new;
end;
$$;

drop trigger if exists chat_rooms_direct_is_private on public.chat_rooms;
create trigger chat_rooms_direct_is_private
  before insert or update on public.chat_rooms
  for each row execute function public.chat_rooms_direct_is_private();

update public.chat_rooms set is_public = false where type = 'direct' and is_public is distinct from false;

-- 4. Nobody promotes themselves ----------------------------------------------
-- The browser creates the profile row on sign-up and sends the role with it.
-- Only an administrator, the service role, or the SQL editor may set a role
-- other than customer/mechanic or change an existing one.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text := coalesce(auth.role(), '');
begin
  if jwt_role = 'service_role'
     or (jwt_role = '' and session_user in ('postgres', 'supabase_admin'))
     or exists (select 1 from profiles where id = auth.uid() and role = 'admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role::text not in ('customer', 'mechanic') then
      new.role := 'customer';
    end if;
  elsif new.role is distinct from old.role then
    raise exception 'Only an administrator can change a role' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_profile_role() from public, anon, authenticated;

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
  before insert or update of role on public.profiles
  for each row execute function public.guard_profile_role();

-- 5. Chat uploads: size and type limits ---------------------------------------
-- The bucket accepted any file of any size. SVG and HTML are left out on
-- purpose: the bucket is public, so they would be served from the storage origin.
update storage.buckets
set file_size_limit = 26214400, -- 25 MB
    allowed_mime_types = array[
      'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
      'video/mp4', 'video/quicktime', 'video/webm',
      'application/pdf', 'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
where id = 'chat-files';
