import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { PGlite } from '@electric-sql/pglite';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const inbox = {};
new Function('exports', ts.transpileModule(read('../src/components/dashboard/admin/inbox/inbox.ts'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(inbox);

test('every source has a new stage and its one-tap statuses exist', () => {
  for (const [id, source] of Object.entries(inbox.SOURCES)) {
    const ids = source.statuses.map((s) => s.id);
    assert.deepEqual(inbox.statusesOf(id, 'new'), ['new']);
    assert.ok(ids.includes(source.closed), id);
    if (source.contacted) assert.ok(ids.includes(source.contacted), id);
  }
});

test('rows of all tables read the same way, newest first', () => {
  const at = (day) => `2026-11-0${day}T10:00:00Z`;
  const items = inbox.newestFirst([
    inbox.toItem('parts', { id: 'a', created_at: at(1), status: 'new', full_name: 'Gio', phone: '555111111', part_name: 'ფარა', car_brand: 'BMW', car_model: 'X5' }),
    inbox.toItem('vip', { id: 7, created_at: at(3), status: 'new', phone: '555222222', plan: 'super_vip', price_gel: 20, service_id: 5 }),
    inbox.toItem('lead', { id: 'b', created_at: at(2), status: null, full_name: 'Nika', phone: '1', lead_type: 'leasing', comment: null }),
  ]);
  assert.deepEqual(items.map((i) => [i.key, i.title, i.status]), [
    ['vip:7', 'Super VIP · 20 ₾', 'new'], ['lead:b', 'ლიზინგი', 'new'], ['parts:a', 'ფარა', 'new'],
  ]);
  assert.equal(items[2].details, 'BMW X5');
  const now = Date.parse(at(3));
  assert.equal(inbox.age(at(3), now + 5 * 60000), '5 წთ');
  assert.equal(inbox.age(at(1), now), '2 დღე');
});

test('notes are visible to administrators only', async () => {
  const db = new PGlite();
  const ADMIN = '00000000-0000-4000-8000-000000000001';
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid', true), '')::uuid$$;
    create function public.is_admin(u uuid) returns boolean language sql stable as $$select u = '${ADMIN}'::uuid$$;
    grant usage on schema public, auth to anon, authenticated;
  `);
  await db.exec(read('../supabase/migrations/20261201120000_admin_notes.sql'));
  await db.exec(`set role authenticated; select set_config('test.uid', '${ADMIN}', false);`);
  await db.exec(`insert into admin_notes values ('vip', '1', 'დავურეკო ხვალ')`);
  assert.equal((await db.query('select * from admin_notes')).rows.length, 1);
  await db.exec(`select set_config('test.uid', '00000000-0000-4000-8000-000000000002', false)`);
  assert.equal((await db.query('select * from admin_notes')).rows.length, 0);
  await assert.rejects(db.exec(`insert into admin_notes values ('vip', '2', 'x')`), /row-level security/);
  await db.exec('reset role; set role anon');
  await assert.rejects(db.query('select * from admin_notes'), /permission denied/);
  await db.close();
});

test('every admin page is reachable from exactly one menu entry', () => {
  const routes = [...read('../src/pages/Dashboard.tsx').matchAll(/path="\/admin([^"]*)"/g)].map((m) => `/dashboard/admin${m[1]}`);
  const listed = [...read('../src/components/dashboard/adminSections.ts').matchAll(/page\("([^"]*)"/g)].map((m) => `/dashboard/admin${m[1]}`);
  assert.deepEqual([...listed].sort(), [...routes].sort());
});
