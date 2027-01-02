import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const ADMIN = '00000000-0000-4000-8000-000000000001';
const ANA = '00000000-0000-4000-8000-000000000002';
const BEKA = '00000000-0000-4000-8000-000000000003';
const EVE = '00000000-0000-4000-8000-000000000004';
const DIRECT = '10000000-0000-4000-8000-000000000001';
const PUBLIC = '10000000-0000-4000-8000-000000000002';
const PRIVATE = '10000000-0000-4000-8000-000000000003';

// The permissive policies below are as loose as the ones this migration has to survive.
async function database() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create schema storage;
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid', true), '')::uuid$$;
    create function auth.role() returns text language sql stable as $$select nullif(current_setting('test.role', true), '')$$;
    create type user_role as enum ('customer', 'mechanic', 'admin');
    create table profiles (id uuid primary key, role user_role not null default 'customer', phone text);
    create table chat_rooms (id uuid primary key default gen_random_uuid(), type text not null, is_public boolean default true, created_by uuid);
    create table chat_participants (id uuid primary key default gen_random_uuid(), room_id uuid not null, user_id uuid not null, unique (room_id, user_id));
    create table messages (id uuid primary key default gen_random_uuid(), room_id uuid not null, sender_id uuid not null, content text);
    create table storage.buckets (id text primary key, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    insert into storage.buckets (id, public) values ('chat-files', true);
    alter table profiles enable row level security;
    alter table chat_rooms enable row level security;
    alter table chat_participants enable row level security;
    alter table messages enable row level security;
    create policy loose on profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
    create policy loose on chat_rooms for all to authenticated using (true) with check (true);
    create policy loose on chat_participants for all to authenticated using (true) with check (true);
    create policy loose on messages for all to authenticated using (true) with check (sender_id = auth.uid());
    grant usage on schema public, auth to anon, authenticated;
    grant all on all tables in schema public to authenticated;
    insert into profiles (id, role) values ('${ADMIN}', 'admin'), ('${ANA}', 'customer'), ('${BEKA}', 'mechanic');
    insert into chat_rooms (id, type, is_public, created_by) values
      ('${DIRECT}', 'direct', true, '${ANA}'), ('${PUBLIC}', 'channel', true, '${ADMIN}'), ('${PRIVATE}', 'channel', false, '${ADMIN}');
    insert into chat_participants (room_id, user_id) values ('${DIRECT}', '${ANA}'), ('${DIRECT}', '${BEKA}');
  `);
  await db.exec(read('../supabase/migrations/20270102120000_chat_role_storage_hardening.sql'));
  await db.exec(`set role authenticated; select set_config('test.role', 'authenticated', false);`);
  return db;
}
const as = (db, id) => db.exec(`select set_config('test.uid', '${id}', false)`);
const denied = /row-level security|Only an administrator/;

test('outsiders cannot join or write into a private conversation', async () => {
  const db = await database();
  await as(db, EVE);
  await assert.rejects(db.exec(`insert into chat_participants (room_id, user_id) values ('${DIRECT}', '${EVE}')`), denied);
  await assert.rejects(db.exec(`insert into chat_participants (room_id, user_id) values ('${PRIVATE}', '${EVE}')`), denied);
  await assert.rejects(db.exec(`insert into messages (room_id, sender_id, content) values ('${DIRECT}', '${EVE}', 'x')`), denied);
  await assert.rejects(db.exec(`insert into chat_participants (room_id, user_id) values ('${PUBLIC}', '${ANA}')`), denied);
  await db.close();
});

test('the flows the app uses still work', async () => {
  const db = await database();
  await as(db, EVE);
  await db.exec(`insert into chat_participants (room_id, user_id) values ('${PUBLIC}', '${EVE}')`);
  await db.exec(`insert into messages (room_id, sender_id, content) values ('${PUBLIC}', '${EVE}', 'hello')`);
  await as(db, BEKA);
  await db.exec(`insert into messages (room_id, sender_id, content) values ('${DIRECT}', '${BEKA}', 'hi')`);
  await assert.rejects(db.exec(`insert into messages (room_id, sender_id, content) values ('${DIRECT}', '${ANA}', 'spoof')`), denied);
  // src/lib/directChat.ts: the creator adds both members in one insert.
  const { rows } = await db.query(`insert into chat_rooms (type, is_public, created_by) values ('direct', true, '${BEKA}') returning id, is_public`);
  assert.equal(rows[0].is_public, false);
  await db.exec(`insert into chat_participants (room_id, user_id) values ('${rows[0].id}', '${BEKA}'), ('${rows[0].id}', '${EVE}')`);
  await as(db, ADMIN);
  await db.exec(`insert into chat_participants (room_id, user_id) values ('${PRIVATE}', '${EVE}')`);
  await db.exec('reset role');
  assert.equal((await db.query(`select is_public from chat_rooms where id = '${DIRECT}'`)).rows[0].is_public, false);
  await db.close();
});

test('a role is set by administrators only', async () => {
  const db = await database();
  await as(db, EVE);
  await db.exec(`insert into profiles (id, role) values ('${EVE}', 'admin')`);
  assert.equal((await db.query(`select role from profiles where id = '${EVE}'`)).rows[0].role, 'customer');
  await assert.rejects(db.exec(`update profiles set role = 'admin' where id = '${EVE}'`), denied);
  await assert.rejects(db.exec(`update profiles set role = 'mechanic' where id = '${EVE}'`), denied);
  await db.exec(`update profiles set phone = '555000000' where id = '${EVE}'`);
  await db.exec('reset role');
  await db.exec(`
    create function test_is_admin() returns boolean language sql stable security definer as $$select exists (select 1 from profiles where id = auth.uid() and role = 'admin')$$;
    create policy admin_all on profiles for all to authenticated using (test_is_admin());
  `);
  await db.exec('set role authenticated');
  await as(db, ADMIN);
  await db.exec(`update profiles set role = 'mechanic' where id = '${EVE}'`);
  await db.exec(`reset role; select set_config('test.role', 'service_role', false); select set_config('test.uid', '', false);`);
  await db.exec(`update profiles set role = 'admin' where id = '${EVE}'`);
  await db.close();
});

test('chat uploads are limited in size and type', async () => {
  const db = await database();
  await db.exec('reset role');
  const bucket = (await db.query(`select * from storage.buckets where id = 'chat-files'`)).rows[0];
  assert.equal(Number(bucket.file_size_limit), 25 * 1024 * 1024);
  assert.ok(bucket.allowed_mime_types.includes('image/jpeg'));
  assert.ok(!bucket.allowed_mime_types.some((type) => /svg|html/.test(type)));
  const client = read('../src/components/chat/ChatFileUpload.tsx');
  for (const type of bucket.allowed_mime_types) assert.ok(client.includes(`'${type}'`), type);
  await db.close();
});
