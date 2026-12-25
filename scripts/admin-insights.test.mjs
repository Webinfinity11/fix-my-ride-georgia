import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const migration = readFileSync(new URL('../supabase/migrations/20261225100000_admin_insights.sql', import.meta.url), 'utf8');
const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';

async function setup(isAdmin = true) {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;
    create function public.is_admin(uuid) returns boolean language sql stable as $$select ${isAdmin}$$;
    create table profiles(id uuid primary key, first_name text, last_name text, phone text);
    create table service_categories(id integer primary key, name text);
    create table mechanic_services(id integer primary key, mechanic_id uuid, category_id integer, name text, description text,
      city text, photos text[], price_from int, price_to int, address text, latitude float, longitude float,
      is_active boolean default true, is_vip_active boolean default false);
    create table service_views(service_id integer, created_at timestamptz default now(), user_agent text, viewer_id uuid);
    create table service_phone_views(like service_views including defaults);
    create table mechanic_profile_views(mechanic_id uuid, created_at timestamptz default now(), user_agent text, viewer_id uuid);
    create table mechanic_phone_views(like mechanic_profile_views including defaults);
    create table search_logs(query text, created_at timestamptz default now());
    create table bookings(mechanic_id uuid, created_at timestamptz default now());
    insert into profiles values ('${A}', 'ანა', 'ა', '1'), ('${B}', 'ბექა', 'ბ', '2');
    insert into service_categories values (1, 'საღებავი');
    insert into mechanic_services(id, mechanic_id, category_id, name, city, photos) values
      (1, '${A}', 1, 'ფარების აღდგენა', 'თბილისი', '{x}'), (2, '${B}', 1, 'ღებვა', 'თბილისი', null);
  `);
  await db.exec(migration);
  return db;
}
const today = `(now() at time zone 'Asia/Tbilisi')::date`;
const insights = async (db) => (await db.query(`select get_admin_insights(${today} - 6, ${today}) as r`)).rows[0].r;

test('ranking, demand, unmatched searches, completeness and VIP log', async () => {
  const db = await setup();
  await db.exec(`
    insert into service_views(service_id) values (1), (1), (2);
    insert into service_phone_views(service_id) values (1);
    insert into mechanic_phone_views(mechanic_id) values ('${A}');
    insert into bookings(mechanic_id) values ('${B}');
    insert into search_logs(query) values ('ფარების'), ('ვულკანიზაცია'), ('ვულკანიზაცია ');
    update mechanic_services set is_vip_active = true where id = 1;
    update mechanic_services set is_vip_active = true where id = 1;
    insert into visit_sources(source) values ('google');
  `);
  const r = await insights(db);
  assert.deepEqual(r.mechanics.map((m) => [m.name, m.views, m.clicks, m.bookings]), [['ანა ა', 2, 2, 0], ['ბექა ბ', 1, 0, 1]]);
  assert.deepEqual(r.demand.map((d) => [d.category, d.city, d.clicks, d.mechanics]), [['საღებავი', 'თბილისი', 1, 2]]);
  assert.deepEqual(r.unmatched, [{ n: 2, name: 'ვულკანიზაცია' }]);
  const photo = r.completeness.filter((c) => c.key === 'photo').map((c) => [c.has, c.services, c.clicks]).sort();
  assert.deepEqual(photo, [[false, 1, 0], [true, 1, 1]]);
  assert.equal(r.vip_changes.length, 1);
  assert.deepEqual(r.sources, [{ n: 1, source: 'google' }]);
  assert.equal(r.weekdays.length, 7);
  assert.equal(r.hours.length, 24);
  await db.close();
});

test('only administrators read; visitors may only add a source label', async () => {
  const db = await setup(false);
  await assert.rejects(insights(db), /Administrator access required/);
  await db.exec('set role anon');
  await db.exec(`insert into visit_sources(source) values ('direct')`);
  await assert.rejects(db.exec(`insert into visit_sources(source) values ('someone@example.com')`), /check constraint/);
  await assert.rejects(db.query('select * from visit_sources'), /permission denied/);
  await assert.rejects(db.query('select * from vip_activations'), /permission denied/);
  await db.close();
});
