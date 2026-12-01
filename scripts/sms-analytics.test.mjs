import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { PGlite } from '@electric-sql/pglite';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const load = (path) => {
  const lib = {};
  new Function('exports', ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText)(lib);
  return lib;
};
const stats = load('../supabase/functions/_shared/stats-sms.ts');
const lead = load('../supabase/functions/_shared/lead-sms.ts');
const status = load('../supabase/functions/_shared/sms-status.ts');
const report = load('../src/components/dashboard/admin/sms/report.ts');

const reply = (code, body) => async () => new Response(JSON.stringify(body), { status: code });
const ADMIN = '00000000-0000-4000-8000-000000000001';
const MECH = '00000000-0000-4000-8000-000000000002';
const OTHER = '00000000-0000-4000-8000-000000000003';

test('a personal link keeps every message in one SMS', async () => {
  const code = stats.newCode();
  assert.match(code, /^[0-9A-Za-z]{6}$/);
  const daily = stats.buildMessage(99999, 9999, 999999, code);
  assert.ok(daily.endsWith(`https://fixup.ge/s/${code}`));
  assert.equal(stats.segments(daily), 1);
  assert.ok(lead.expiryMessage('2026-12-28', 9999, 999, stats.shortLink(code)).length <= 70);

  const claimed = [];
  await stats.sendAll([{ phone: '555111111', views: 1, calls: 1 }], {
    code: () => 'Abc123',
    claim: async (r, content, linkCode) => (claimed.push([content, linkCode]), 1),
    send: async () => ({ status: 'sent' }),
    record: async () => {},
  });
  assert.deepEqual(claimed, [['გუშინ: ნახვა 1, დარეკა 1.\nhttps://fixup.ge/s/Abc123', 'Abc123']]);
  const sent = await stats.sendSms('K', '5', 'x', reply(200, { data: [{ messageId: 'a', qnt: 2 }] }));
  assert.deepEqual(sent, { status: 'sent', messageId: 'a', parts: 2 });
});

test('delivery reports and balance are read without guessing', async () => {
  const check = (code, body, age = 1) => status.checkDelivery('K', 'id', age, reply(code, body));
  assert.deepEqual(await check(200, { data: [{ statusId: 1 }] }), { delivery: 'delivered' });
  assert.deepEqual(await check(200, { data: [{ statusId: 2 }] }), { delivery: 'undelivered' });
  assert.deepEqual(await check(200, { data: [{ statusId: 0 }] }), { delivery: 'pending' });
  assert.deepEqual(await check(200, {}), { delivery: null });
  assert.deepEqual(await check(403, { message: 'no record found' }), { delivery: null });
  assert.deepEqual(await check(403, { message: 'no record found' }, 30), { delivery: 'unknown' });
  assert.deepEqual(await check(401, {}), { delivery: null, fatal: true });
  assert.deepEqual(await status.getBalance('K', reply(200, { data: { balance: '12.50', overdraft: '0.00' } })), { balance: 12.5, overdraft: 0 });
  assert.equal(await status.getBalance('K', reply(404, {})), null);
});

test('warnings and CSV', () => {
  const base = { by_kind: [], daily: [], price: 0.025, balance: { balance: 5, overdraft: 0, checked_at: '' }, spend_7d: 7, today: { stats: 10, problems: 0, total: 10, hour: 15 } };
  assert.deepEqual(report.alerts({ ...base, balance: { balance: 100, overdraft: 0 } }), []);
  assert.match(report.alerts(base)[0].text, /5 დღეს/);
  assert.equal(report.alerts({ ...base, balance: { balance: 0, overdraft: 0 } })[0].level, 'critical');
  assert.equal(report.alerts({ ...base, balance: null, today: { ...base.today, stats: 0 } }).length, 1);
  assert.equal(report.alerts({ ...base, balance: null, today: { ...base.today, stats: 0, hour: 9 } }).length, 0);
  assert.equal(report.percent(0, 0), '—');
  const csv = report.logCsv([{ kind: 'stats', created_at: '2026-12-01T07:00:00Z', phone: '555111111', name: '=cmd', content: 'a\nb', status: 'sent', delivery_status: 'delivered', parts: 1, clicked_at: null, error: null }]);
  assert.ok(csv.includes(`"'=cmd"`) && csv.includes('"a b"') && csv.includes('11:00'));
});

async function setup() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid', true), '')::uuid$$;
    create function public.is_admin(u uuid) returns boolean language sql stable as $$select u = '${ADMIN}'::uuid$$;
    create table profiles(id uuid primary key, first_name text, last_name text, phone text);
    create table mechanic_profiles(id uuid primary key, display_id integer);
    create table mechanic_services(id integer primary key, mechanic_id uuid, is_active boolean, is_vip_active boolean default false);
    create table service_views(service_id integer, viewer_id uuid, created_at timestamptz default now());
    create table service_phone_views(like service_views including defaults);
    create table mechanic_profile_views(mechanic_id uuid, viewer_id uuid, created_at timestamptz default now());
    create table mechanic_phone_views(like mechanic_profile_views including defaults);
    create table vip_requests(mechanic_id uuid, requested_at timestamptz default now());
    insert into profiles values ('${MECH}', 'Gio', 'M', '+995 555 11 11 11'), ('${OTHER}', 'Nika', 'K', '555222222');
    insert into mechanic_profiles values ('${MECH}', 200);
    grant usage on schema public, auth to anon, authenticated, service_role;
  `);
  await db.exec(read('../supabase/migrations/20261127120000_mechanic_stats_sms.sql'));
  await db.exec(read('../supabase/migrations/20261127220000_vip_promo_sms.sql'));
  await db.exec(read('../supabase/migrations/20261201100000_sms_analytics.sql'));
  await db.exec(`
    insert into sms_log(mechanic_id, phone, views, calls, content, status, code, delivery_status, parts) values
      ('${MECH}', '555111111', 5, 1, 'გუშინ', 'sent', 'Abc123', 'delivered', 1);
    insert into sms_campaign_log(campaign, phone, status, error) values
      ('vip-2026-11-27', '555222222', 'sent', null), ('vip-expiry-1-2026-12-01', '555111111', 'failed', '403 x');
    insert into vip_requests(mechanic_id) values ('${MECH}');
  `);
  return db;
}
const as = (db, uid) => db.query(`select set_config('test.uid', $1, false)`, [uid]);
const one = async (db, sql, args) => (await db.query(sql, args)).rows[0].r;
const TODAY = `(now() at time zone 'Asia/Tbilisi')::date`;

test('reports are for administrators only and add up', async () => {
  const db = await setup();
  const overview = `select get_sms_overview(${TODAY} - 6, ${TODAY}) as r`;
  await as(db, MECH);
  await assert.rejects(one(db, overview), /Administrator/);
  await db.exec('set role authenticated');
  await assert.rejects(db.query('select * from sms_all'), /permission denied/);
  await assert.rejects(db.query('select * from sms_campaign_log'), /permission denied/);
  await as(db, ADMIN);

  const data = await one(db, overview);
  const all = report.sumCounts(data.by_kind);
  assert.deepEqual([all.total, all.sent, all.failed, all.delivered, all.parts, all.linked, all.clicked], [3, 2, 1, 1, 2, 1, 0]);
  assert.equal(data.daily.length, 7);
  assert.equal(data.daily[6].sent, 2);
  assert.equal(data.daily[0].sent, 0);
  assert.equal(data.today.stats, 1);
  assert.equal(data.balance, null);

  const log = (kind, st, search) => one(db, `select get_sms_log(${TODAY}, ${TODAY}, $1, $2, $3) as r`, [kind, st, search]);
  assert.equal((await log(null, null, null)).total, 3);
  assert.equal((await log('promo', null, null)).rows[0].name, 'Nika K');
  assert.equal((await log(null, 'failed', null)).rows[0].kind, 'vip_expiry');
  assert.equal((await log(null, null, 'gio')).total, 2);
  assert.equal((await log(null, null, '%')).total, 0);

  // The setup's VIP request came right after Gio's SMS; Nika asked for nothing.
  const people = await one(db, `select get_sms_recipients(${TODAY}, ${TODAY}) as r`);
  assert.deepEqual(people.map((p) => [p.phone, p.sms, p.vip_after]), [['555111111', 1, true], ['555222222', 1, false]]);
  await db.close();
});

test('a visitor can only count an opening of an existing link', async () => {
  const db = await setup();
  await db.exec('set role anon');
  const click = (code) => one(db, 'select record_sms_click($1) as r', [code]);
  assert.deepEqual(await click('Abc123'), { path: '/mechanic/200', mechanic_id: MECH });
  await click('Abc123');
  assert.equal(await click('zzzzzz'), null);
  assert.equal(await click("a' or 1"), null);
  await assert.rejects(db.query('select * from sms_log'), /permission denied/);
  await assert.rejects(db.query(`select get_sms_overview(current_date, current_date)`), /permission denied/);
  await db.exec('reset role');
  const row = (await db.query('select click_count, clicked_at is not null as opened from sms_log')).rows[0];
  assert.deepEqual(row, { click_count: 2, opened: true });
  await db.exec(`update sms_campaign_log set code = 'Vip123' where campaign like 'vip-expiry%'`);
  assert.deepEqual(await click('Vip123'), { path: '/vip', mechanic_id: null });
  await db.close();
});
