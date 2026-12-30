import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const migration = readFileSync(new URL('../supabase/migrations/20261230221000_marketplace_access.sql', import.meta.url), 'utf8');
const owner = '11111111-1111-4111-8111-111111111111';
const user = '22222222-2222-4222-8222-222222222222';
const admin = '33333333-3333-4333-8333-333333333333';
const visible = '44444444-4444-4444-8444-444444444444';
const hidden = '55555555-5555-4555-8555-555555555555';

// Model the original permissive grants, not just the policy expressions.
const tables = {
  mechanic_services: 'id int, mechanic_id uuid, is_active boolean',
  reviews: 'id int, mechanic_id uuid, user_id uuid, rating int, comment text, images text[], created_at timestamptz, updated_at timestamptz, booking_id uuid',
  service_reviews: 'id int, service_id int, user_id uuid, rating int, comment text, images text[], created_at timestamptz, updated_at timestamptz, booking_id uuid',
  portfolio_items: 'mechanic_id uuid',
  fuel_prices_cache: 'id int',
  fuel_votes: 'user_id uuid, brand_id uuid, created_at timestamptz',
  post_likes: 'post_id uuid, user_id uuid',
  reactions: 'post_id uuid, user_id uuid, reaction_type text',
  post_media: 'post_id uuid, media_url text, media_type text, thumbnail_url text',
  post_tags: 'post_id uuid, tag_id uuid',
  tags: 'id uuid, name text, slug text',
  contact_messages: "user_id uuid, name text, email text, topic text, subject text, message text, status text default 'unread', assigned_to uuid",
  auto_leads: "full_name text, phone text, comment text, lead_type text, status text default 'new'",
  evacuation_requests: "full_name text, phone text, description text, status text default 'new'",
  parts_orders: "full_name text, phone text, car_brand text, car_model text, car_year text, engine_volume text, part_name text, part_description text, status text default 'new'",
  service_views: 'service_id int, viewer_id uuid, user_agent text, ip_address inet, created_at timestamptz default now()',
  service_phone_views: 'service_id int, viewer_id uuid, user_agent text, ip_address inet',
  mechanic_profile_views: 'mechanic_id uuid, viewer_id uuid, user_agent text',
  mechanic_phone_views: 'mechanic_id uuid, viewer_id uuid, user_agent text',
  banner_analytics: 'banner_id uuid, event_type text',
  visit_sources: 'source text',
  search_logs: 'query text, source text, viewer_id uuid',
};
const policies = [...migration.matchAll(/(?:alter policy|drop policy if exists) "([^"]+)" on public\.(\w+)/gi)];
async function setup(db) {
  assert.equal(policies.length, 23);
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('app.uid',true),'')::uuid $$;
    create function public.is_admin(uuid) returns boolean language sql stable as $$select $1='${admin}'::uuid$$;
    grant usage on schema public,auth to anon, authenticated, service_role;
    create table mechanic_profiles(id uuid);
    create table profiles(id uuid,first_name text,last_name text,avatar_url text);
    create table posts(id uuid, author_id uuid, content text, is_deleted boolean, created_at timestamptz, view_count int);
    create table post_saves(post_id uuid, user_id uuid);
    create table comments(post_id uuid, is_deleted boolean);
    create table site_banners(id uuid,is_active boolean);
    create table fuel_brands(id uuid,name text);
    ${Object.entries(tables).map(([name,columns]) =>
      'create table '+name+'('+columns+');alter table '+name+' enable row level security;').join('\n')}
    ${policies.map(([,name,table]) => 'create policy "' + name + '" on ' + table +
      (/insert|create|records|track/i.test(name) ? ' for insert with check(true);' : ' for select using(true);')).join('\n')}
    grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
    create policy "Admins can update leads" on auto_leads for update using (is_admin(auth.uid()));
    create policy "Admins can view leads" on auto_leads for select using (is_admin(auth.uid()));
    insert into profiles(id) values ('${owner}');
    insert into mechanic_profiles values ('${owner}');
    insert into mechanic_services values (1,'${owner}',true),(2,'${owner}',false);
    insert into reviews(id,mechanic_id,user_id) values (1,'${owner}','${user}'),(2,'${hidden}','${user}');
    insert into service_reviews(id,service_id,user_id) values (1,1,'${user}'),(2,2,'${user}');
    insert into portfolio_items values ('${owner}'), ('${hidden}');
    insert into site_banners values ('${visible}',true), ('${hidden}',false);
    insert into fuel_prices_cache values (1);
    insert into fuel_brands values ('${visible}','brand');
    insert into fuel_votes values ('${user}','${visible}',now()),('${owner}','${visible}',now());
    insert into posts(id,author_id,is_deleted,view_count) values
      ('${visible}','${owner}',false,0),('${hidden}','${owner}',true,0);
    insert into tags(id) values ('${visible}'), ('${hidden}');
    insert into post_tags values ('${visible}','${visible}'), ('${hidden}','${hidden}');
    insert into post_media(post_id) values ('${visible}'), ('${hidden}');
    insert into post_likes values ('${visible}','${user}'), ('${visible}','${owner}');
    insert into reactions values ('${visible}','${user}','like'), ('${visible}','${owner}','like'), ('${hidden}','${owner}','fire');
  `);
  await db.exec(migration);
  await db.exec(migration);
}

test('marketplace access rules preserve the public site and isolate personal data', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await setup(db);
  const as = async (uid = '') => db.exec(`reset role; set role ${uid ? 'authenticated' : 'anon'}; set app.uid = '${uid}';`);
  const rows = async sql => (await db.query(sql)).rows;
  const deny = sql => assert.rejects(db.query(sql), e => e.code === '42501', sql);
  await t.test('catalogue publication, ownership and booking privacy', async () => {
    await as();
    for (const table of ['mechanic_services','reviews','service_reviews','portfolio_items','post_media','post_tags','tags']) {
      assert.equal((await rows('select 1 from '+table)).length, 1, table);
    }
    for (const table of ['reviews','service_reviews']) {
      await rows('select id, rating, comment, created_at, user_id from '+table);
      await deny('select booking_id from '+table);
    }
    for (const uid of [owner,admin]) {
      await as(uid);
      assert.equal((await rows('select id from mechanic_services')).length, 2);
    }
    await as(user);
    assert.equal((await rows('select id from mechanic_services')).length, 1);
  });
  await t.test('private votes, likes and reactions with public aggregate counts', async () => {
    await as();
    await deny('select * from fuel_prices_cache');
    await deny(`select * from get_user_vote('${user}')`);
    for (const table of ['fuel_votes','post_likes','reactions']) assert.deepEqual(await rows('select * from '+table), []);
    assert.deepEqual(await rows(`select get_reaction_counts('${visible}') a, get_reaction_counts('${hidden}') b`), [{a:{like:2}, b:{}}]);
    assert.deepEqual(await rows(`select like_count::int, is_liked from get_post_details('${visible}')`), [{like_count:2,is_liked:false}]);
    await as(user);
    for (const table of ['fuel_votes','post_likes','reactions']) assert.deepEqual(await rows('select user_id from '+table), [{user_id:user}]);
    assert.equal((await rows(`select * from get_user_vote('${user}')`)).length, 1);
    assert.deepEqual(await rows(`select * from get_user_vote('${owner}')`), []);
    assert.deepEqual(await rows(`select like_count::int, is_liked from get_post_details('${visible}')`), [{like_count:2,is_liked:true}]);
    await deny("insert into tags(name) values ('example')");
    await db.exec("set role service_role; insert into tags(name) values ('example'); select * from fuel_prices_cache");
  });
  await t.test('guest requests, member contact messages and admin-only workflow', async () => {
    await as();
    await rows("insert into evacuation_requests(full_name,phone) values ('Guest','+995599123456')");
    await rows("insert into parts_orders(full_name,phone,car_brand,car_model,part_name) values ('Guest','599 12 34 56','','A','door')");
    const lead = "insert into auto_leads(full_name,phone,lead_type,status) values ('Guest','599123456','service',";
    await rows(lead + "'new')");
    await deny(lead + "'closed')");
    await deny("insert into evacuation_requests(full_name,phone,status) values ('Guest','599123456','closed')");
    await deny("insert into parts_orders(full_name,phone) values ('Guest','599123456')");
    assert.deepEqual(await rows('select * from auto_leads'), []);
    const contact = uid => `insert into contact_messages(user_id,name,email,message) values ('${uid}','Test','test@example.org','hello')`;
    await deny(contact(user));
    await as(user);
    await rows(contact(user));
    await deny(contact(owner));
    await deny(`insert into contact_messages(user_id,assigned_to) values ('${user}','${owner}')`);
    await as(admin);
    assert.equal((await rows("update auto_leads set status='closed' returning *")).length,1);
  });
  await t.test('attribution, valid targets and server-owned fields', async () => {
    await as();
    for (const table of ['service_views','service_phone_views']) {
      await rows(`insert into ${table}(service_id,viewer_id,user_agent) values (1,null,'browser')`);
      await deny(`insert into ${table}(service_id,viewer_id) values (1,'${owner}')`);
      await deny(`insert into ${table}(service_id) values (2)`);
    }
    await deny('insert into service_views(service_id,created_at) values (1,now())');
    await rows("insert into visit_sources(source) values ('direct')");
    await deny("insert into visit_sources(source) values ('bad')");
    await rows(`insert into banner_analytics(banner_id,event_type) values ('${visible}','click')`);
    await deny(`insert into banner_analytics(banner_id,event_type) values ('${hidden}','click')`);
    await rows("insert into search_logs(query) values ('engine')");
    await as(user);
    for (const table of ['mechanic_profile_views','mechanic_phone_views']) {
      await rows(`insert into ${table}(mechanic_id,viewer_id) values ('${owner}','${user}')`);
      await deny(`insert into ${table}(mechanic_id,viewer_id) values ('${owner}','${admin}')`);
    }
    await rows(`insert into search_logs(query,source,viewer_id) values ('engine','home','${user}')`);
    await deny(`insert into search_logs(query,source,viewer_id) values ('engine','home','${owner}')`);
  });
});
