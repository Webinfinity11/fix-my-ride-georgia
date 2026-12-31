import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import ts from 'typescript';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const readers = read('supabase/migrations/20261231153000_account_profile_reads.sql');
const restrict = read('supabase/migrations/20261231153100_limit_profile_columns.sql');
const owner = '11111111-1111-4111-8111-111111111111';
const customer = '22222222-2222-4222-8222-222222222222';
const admin = '33333333-3333-4333-8333-333333333333';
const fresh = '44444444-4444-4444-8444-444444444444';
const privateFields = ['street', 'building', 'apartment', 'full_address', 'email'];

test('profile rollout keeps public joins, own account and administrator access separate', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const rows = async sql => (await db.query(sql)).rows;
  const deny = sql => assert.rejects(db.query(sql), e => e.code === '42501', sql);
  const login = (uid = '') => db.exec(`reset role; set role ${uid ? 'authenticated' : 'anon'}; set app.uid = '${uid}';`);
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('app.uid',true),'')::uuid $$;
    grant usage on schema public,auth to anon, authenticated, service_role;
    create type public.user_role as enum ('admin','customer','mechanic');
    create table profiles(
      id uuid primary key,first_name text,last_name text,full_name text,email text,
      phone text,avatar_url text,city text,district text,street text,building text,apartment text,
      full_address text,role public.user_role,is_verified boolean,created_at timestamptz,updated_at timestamptz);
    alter table profiles enable row level security;
    create policy visible on profiles for select using(role='mechanic' or id=auth.uid() or auth.uid()='${admin}');
    create policy self on profiles for insert with check(id=auth.uid());
    create policy change on profiles for update using(id=auth.uid() or auth.uid()='${admin}');
    grant select on profiles to anon,authenticated,service_role;
    grant select(email,street) on profiles to anon,authenticated;
    grant insert,update on profiles to authenticated;
    create table services(mechanic_id uuid references profiles(id), address text);
    grant select on services to anon, authenticated;
    insert into profiles(id,role,email,phone,street,full_address) values
      ('${owner}','mechanic','owner@example.invalid','555000000','Private','House'),
      ('${customer}','customer','customer@example.invalid','555111111','Home','Apartment'),
      ('${admin}','admin','admin@example.invalid',null,null,null);
    insert into services values ('${owner}','Garage');
  `);
  const snapshot = await rows('select * from profiles order by id');
  await db.exec(readers);
  await login(owner);
  assert.deepEqual(await rows('select * from profiles where id=auth.uid()'), await rows('select * from my_account_profile()'));
  await db.exec('reset role');
  await db.exec(restrict);
  await db.exec(readers);
  await db.exec(restrict);
  assert.deepEqual(await rows('select * from profiles order by id'),snapshot);

  await t.test('public service phone and shop location remain available, household fields stay private',async()=>{
    await login();
    assert.deepEqual(await rows('select p.phone,s.address from profiles p join services s on p.id=s.mechanic_id'),
      [{phone:'555000000',address:'Garage'}]);
    assert.deepEqual(await rows('select id from profiles'),[{id:owner}]);
    await deny('select * from my_account_profile()');
    await deny('select * from admin_profile_contacts()');
    for(const uid of ['',owner,customer,admin]){
      await login(uid);
      for(const field of privateFields) await deny('select '+field+' from profiles');
      await deny("select id from profiles where email='unknown'");
      await deny('select * from profiles');
    }
  });
  await t.test('self reads follow the current account and do not depend on a client-supplied user ID',async()=>{
    for (const uid of [customer,owner]){
      await login(uid);
      assert.deepEqual(await rows('select * from my_account_profile()'),snapshot.filter(p=>p.id===uid));
      assert.deepEqual(await rows('select * from admin_profile_contacts()'),[]);
      assert.deepEqual(await rows(`select * from admin_profile_contacts(array['${owner}']::uuid[])`),[]);
    }
    await login(fresh);
    assert.deepEqual(await rows('select * from my_account_profile()'),[]);
    await db.exec("insert into profiles(id,email,role) values (auth.uid(),'test@example.invalid','customer')");
    assert.deepEqual(await rows("update profiles set street='Updated',full_address='Updated' where id=auth.uid() returning id"),[{id:fresh}]);
    assert.deepEqual(await rows('select street from my_account_profile()'),[{street:'Updated'}]);
  });
  await t.test('admins see scoped contacts and can edit emails without retrieving private addresses',async()=>{
    await login(admin);
    const contacts = await rows('select * from admin_profile_contacts()');
    assert.equal(contacts.length,4);
    for(const key of privateFields.filter(k=>k!=='email')) assert.ok(!(key in contacts[0]));
    assert.deepEqual(await rows(`update profiles set email='new@example.invalid' where id='${customer}' returning id`),[{id:customer}]);
    assert.deepEqual(await rows(`select email from admin_profile_contacts(array['${customer}']::uuid[])`),[{email:'new@example.invalid'}]);
    await db.exec('reset role; set role service_role');
    assert.equal((await rows('select * from profiles')).length,4);
  });
});

test('client console messages cannot contain form values, profile objects or raw exceptions',()=>{
  const files = readdirSync(new URL('../src/',import.meta.url),{recursive:true}).filter(file=>/\.tsx?$/.test(file));
  const unsafe=[];
  for(const file of files){
    const source=read('src/'+file);
    if(!source.includes('console')) continue;
    const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true);
    function check(node){
      if(ts.isCallExpression(node) && /^console\./.test(node.expression.getText(ast))
        && !node.arguments.every(arg=>ts.isStringLiteral(arg))) {
        unsafe.push(file+':'+(ast.getLineAndCharacterOfPosition(node.getStart(ast)).line+1));
      }
      ts.forEachChild(node,check);
    }
    check(ast);
  }
  assert.deepEqual(unsafe,[]);
});

test('profile audits record fields and roles without copying profile data',()=>{
  const src=read('src/components/dashboard/admin/UserEditDialog.tsx');
  assert.match(src,/changed_fields:/);
  assert.doesNotMatch(src,/old_data:|new_data:|JSON\.stringify\(user\)/);
  assert.doesNotMatch(read('src/components/dashboard/mechanic/MechanicBookings.tsx'),/user_id\(\*\)/);
});
