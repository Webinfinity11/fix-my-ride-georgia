import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const migration = file => readFileSync(new URL('../supabase/migrations/' + file, import.meta.url), 'utf8');
const original = migration('create_mechanic_vacancies.sql');
const permissions = migration('20261231140000_vacancy_permissions.sql');
const owner = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const customer = '33333333-3333-4333-8333-333333333333';
const admin = '44444444-4444-4444-8444-444444444444';

test('vacancy permissions on the original schema', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const as = (uid = '') => db.exec(`reset role; set role ${uid ? 'authenticated' : 'anon'}; set app.uid = '${uid}';`);
  const rows = async sql => (await db.query(sql)).rows;
  const denied = sql => assert.rejects(db.query(sql), e => e.code === '42501', sql);
  const create = (id, active = true) => `insert into mechanic_vacancies(mechanic_id,title,description,is_active)
    values ('${id}','Job','Details',${active}) returning *`;
  const titles = async () => (await rows('select title from mechanic_vacancies order by id')).map(r => r.title);
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('app.uid',true),'')::uuid $$;
    grant usage on schema public, auth to anon, authenticated;
    create table profiles(id uuid primary key, role text not null);
    insert into profiles values ('${owner}','mechanic'), ('${other}','mechanic'),
      ('${customer}','customer'), ('${admin}','admin');
    alter table profiles enable row level security;
    create policy own_profile on profiles for select using (id = auth.uid() or role = 'mechanic');
    grant select on profiles to anon, authenticated;
    ${original}
    grant all on mechanic_vacancies to anon, authenticated;
    grant all on mechanic_vacancies_id_seq to anon, authenticated;
    insert into mechanic_vacancies(mechanic_id,title,is_active) values
      ('${owner}','Public',true), ('${owner}','Draft',false), ('${customer}','Existing',true);
  `);
  const snapshot = await rows('select * from mechanic_vacancies order by id');
  await db.exec(permissions);
  await db.exec(permissions);
  assert.deepEqual(await rows('select * from mechanic_vacancies order by id'), snapshot);

  await t.test('guests see active listings and have no write grants', async () => {
    await as();
    assert.deepEqual(await titles(), ['Public','Existing']);
    await denied(create(owner));
    await denied("update mechanic_vacancies set title = 'Changed' where id = 1");
    await denied('delete from mechanic_vacancies where id = 1');
    await denied('truncate mechanic_vacancies');
  });
  await t.test('customers keep public reads but cannot manage even existing listings', async () => {
    await as(customer);
    assert.deepEqual(await titles(), ['Public','Existing']);
    await denied(create(customer));
    await denied(create(customer, false));
    await denied(create(owner));
    assert.deepEqual(await rows('update mechanic_vacancies set is_active=false where id=3 returning id'), []);
    assert.deepEqual(await rows('delete from mechanic_vacancies where id=3 returning id'), []);
    await denied('truncate mechanic_vacancies');
  });
  await t.test('mechanic dashboard supports create, read, edit, publish and delete', async () => {
    await as(owner);
    assert.deepEqual(await titles(), ['Public','Draft','Existing']);
    const [draft] = await rows(create(owner, false));
    assert.equal(draft.mechanic_id, owner);
    assert.equal(draft.is_active, false);
    assert.equal((await rows(`update mechanic_vacancies set title='New',description='Edited',
      is_active=true where id=${draft.id} returning title`))[0].title, 'New');
    await as();
    assert.deepEqual(await titles(), ['Public','Existing','New']);
    await as(owner);
    assert.equal((await rows(`delete from mechanic_vacancies where id=${draft.id} returning id`)).length,1);
  });
  await t.test('mechanics cannot assign a different owner or change another mechanic’s listings', async () => {
    await as(other);
    assert.deepEqual(await titles(), ['Public','Existing']);
    await denied(create(owner));
    assert.deepEqual(await rows('update mechanic_vacancies set is_active=false where id=1 returning id'), []);
    assert.deepEqual(await rows('delete from mechanic_vacancies where id=1 returning id'), []);
    await as(owner);
    await denied(`update mechanic_vacancies set mechanic_id='${other}' where id=1`);
  });
  await t.test('a role change takes effect without changing the session identifier', async () => {
    await db.exec(`reset role; update profiles set role='customer' where id='${owner}'; set role authenticated;`);
    await denied(create(owner));
    assert.deepEqual(await rows('update mechanic_vacancies set is_active=true where id=2 returning id'), []);
    assert.deepEqual(await rows('delete from mechanic_vacancies where id=2 returning id'), []);
    await db.exec(`reset role; update profiles set role='mechanic' where id='${owner}';`);
  });
  await t.test('admins still manage all vacancies, including inactive ones', async () => {
    await as(admin);
    assert.deepEqual(await titles(), ['Public','Draft','Existing']);
    const [created] = await rows(create(other, false));
    assert.equal((await rows(`update mechanic_vacancies set is_active=true where id=${created.id} returning id`)).length,1);
    assert.equal((await rows(`delete from mechanic_vacancies where id=${created.id} returning id`)).length,1);
  });
  await db.exec('reset role');
  assert.deepEqual(await rows('select * from mechanic_vacancies order by id'), snapshot);
});
