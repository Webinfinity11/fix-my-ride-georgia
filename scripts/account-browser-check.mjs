// node scripts/account-browser-check.mjs [dist]. No remote requests or real accounts.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer';
import { createPreviewServer } from './preview-static.mjs';

const preview = createPreviewServer(resolve(process.argv[2] || 'dist'));
await new Promise(done => preview.listen(0, '127.0.0.1', done));
const base = 'http://127.0.0.1:' + preview.address().port;
const browser = await puppeteer.launch({ headless: true });
const authKey = 'sb-kwozniwtygkdoagjegom-auth-token';
const guestKey = 'fixup_saved_services';
const session = id => ({
  access_token: 'test-' + id, refresh_token: 'mock', expires_at: Math.floor(Date.now() / 1000) + 3600,
  expires_in: 3600, token_type: 'bearer', user: { id, email: id + '@example.invalid', user_metadata: {} },
});
const profiles = [], batches = [], errors = [], peers = [];
const account = { alice: [901, 902], bob: [703] };
const saved = id => ({ service_id: id, notes: 'note-' + id, created_at: '2026-05-04T00:00:00Z' });
const card = id => ({ id, name: 'card-' + id, mechanic_id: 'm', photos: [], mechanic: { first_name: 'Test' } });
const row = (number, room = 'first') => ({
  id: String(number).padStart(4, '0'), room_id: room, content: room + '-' + number + '-msg', sender_id: 'peer',
  created_at: '2026-01-01T00:00:00+00:00', profiles: { first_name: 'Peer' },
});
const history = Array.from({ length: 150 }, (_, i) => row(150 - i));
const sleep = ms => new Promise(done => setTimeout(done, ms));
let profileFailure = false, failSend = true, slowRoom = false, slowProfile = false, failSaved = false;
let older = false;
let newProfile, registration;
const writes = [];
async function intercept(request) {
  const url = new URL(request.url());
  if (url.origin === base) return request.continue();
  if (!url.pathname.match(/^\/(auth|rest)\/v1\//)) return request.abort();
  const method = request.method(), table = url.pathname.split('/').at(-1);
  const get = key => url.searchParams.get(key)?.replace(/^eq\./, '');
  const ids = key => get(key).slice(4, -1).split(',');
  const reply = (value, status = 200) => request.respond({
    status, contentType: 'application/json', body: JSON.stringify(value),
    headers: { 'access-control-allow-origin': '*',
      'access-control-allow-headers': request.headers()['access-control-request-headers'] || '*',
      'access-control-allow-methods': 'GET, HEAD, POST, PATCH, DELETE, OPTIONS' },
  });
  if (method === 'OPTIONS') return reply({});
  if (table === 'signup') {
    registration = JSON.parse(request.postData()).data;
    return reply({ id: 'new-user', user_metadata: registration });
  }
  if (table === 'token') {
    const signed = session('new-user');
    signed.user.user_metadata = registration;
    return reply(signed);
  }
  if (table === 'mechanic_profiles' && method === 'POST') {
    writes.push(table);
    return reply([]);
  }
  if (table === 'admin_profile_contacts') {
    assert.equal(request.headers().authorization, 'Bearer test-operator');
    const args = JSON.parse(request.postData() || '{}');
    if (args.p_ids) {
      assert.deepEqual(args.p_ids, ['fixture']);
      assert.equal(get('select'), 'id,email');
    }
    return reply([{id:'fixture', first_name:'Test', last_name:'User', role:'customer',
      email:'contact@example.invalid', created_at:'2026-01-01T00:00:00Z'}]);
  }
  if (table === 'bookings' && get('mechanic_id') === 'bob') {
    assert.ok(!get('select').includes('*'));
    return reply([{id:555,status:'pending',scheduled_date:'2026-01-01',scheduled_time:'12:00:00',
      service:{name:'Fixture repair'}, customer_profile:{first_name:'Client',last_name:'Test',phone:'555777999'}}]);
  }
  if (table === 'profiles' || table === 'my_account_profile') {
    if (method === 'GET' && table === 'profiles') return reply({message:'private columns denied'},403);
    if (method === 'POST') {
      writes.push(table);
      newProfile = JSON.parse(request.postData());
      return reply([]);
    }
    const id = get('id');
    profiles.push(id);
    if (id === 'new-user') return reply(newProfile ? [newProfile] : []);
    if (profileFailure) return reply({ message: 'offline' }, 503);
    if (slowProfile && id === 'alice') await sleep(750);
    assert.equal(request.headers().authorization, 'Bearer test-'+id);
    return reply([{ id, first_name: id, full_address: 'Private '+id,
      role: id === 'bob' ? 'mechanic' : id === 'operator' ? 'admin' : 'customer' }]);
  }
  if (table === 'saved_services') {
    const id = get('user_id');
    if (get('select')?.includes('user:profiles(')) {
      assert.ok(!get('select').includes('email'));
      return reply([{id:'saved', created_at:'2026-01-01T00:00:00Z',user:{id:'fixture',first_name:'Test'},
        service:{name:'Service',slug:'slug',city:'Tbilisi'}}]);
    }
    if (method === 'DELETE') {
      if (failSaved) return reply({ message: 'denied' }, 403);
      account[id] = account[id].filter(n => n !== Number(get('service_id')));
      return reply([]);
    }
    if (method === 'POST') {
      const { user_id, service_id } = JSON.parse(request.postData());
      account[user_id].push(service_id);
      return reply([]);
    }
    return reply((account[id] ?? []).map(saved));
  }
  if (table === 'mechanic_services' && get('id')?.startsWith('in.')) {
    assert.equal(get('is_active'), 'true');
    const batch = ids('id').map(Number);
    batches.push(batch);
    return reply(batch.reverse().filter(n => n !== 999).map(card));
  }
  if (table === 'mechanic_services' && get('select')?.startsWith('id,mechanic_id,is_vip_active')) {
    return reply([card(704)]);
  }
  if (table === 'chat_rooms') {
    return reply(get('chat_participants.user_id') ? ['first', 'second'].map(id => ({ id, type: 'direct' })) : []);
  }
  if (table === 'chat_participants' && get('room_id')?.startsWith('in.')) {
    const rooms = ids('room_id');
    peers.push(rooms);
    return reply(rooms.map(room_id => ({ room_id, profiles: { id: room_id, first_name: 'Room-' + room_id } })));
  }
  if (table === 'messages') {
    if (method === 'POST') {
      if (failSend) return reply({ message: 'offline' }, 503);
      return reply({ ...row(151), ...JSON.parse(request.postData()) }, 201);
    }
    if (get('room_id') === 'second') return reply([row(1, 'second')]);
    if (slowRoom) await sleep(700);
    assert.equal(get('order'), 'created_at.desc.nullslast,id.desc');
    assert.equal(get('limit'), '101');
    if (get('or')) {
      assert.match(get('or'), /created_at\.eq\.2026-01-01T00:00:00\+00:00,id\.lt\.0051/);
      older = true;
      return reply(history.slice(100));
    }
    return reply(history.slice(0, 101));
  }
  if (table === 'logout') return reply({});
  return reply([]);
}
async function newPage() {
  const page = await browser.newPage();
  page.setDefaultTimeout(8500);
  await page.setViewport({ width: 1300, height: 800 });
  await page.setRequestInterception(true);
  page.on('request', req => intercept(req).catch(error => { errors.push(error.message); void req.abort().catch(() => {}); }));
  page.on('pageerror', error => errors.push(error.message));
  await page.evaluateOnNewDocument(() => {
    window.WebSocket = class {
      readyState = 0;
      close() { this.readyState = 3; }
      send() {}
      addEventListener() {}
      removeEventListener() {}
    };
  });
  await page.goto(base + '/login');
  return page;
}
const see = (page, label) => page.waitForFunction(text => document.body.innerText.includes(text), {}, label);
const contains = (page, label) => page.evaluate(text => document.body.innerText.includes(text), label);
const click = (page, text) => page.evaluate(label => {
  const el = [...document.querySelectorAll('button,[role=menuitem]')].find(el => el.textContent.includes(label));
  if (!el) throw new Error('Missing ' + label);
  el.click();
}, text);
async function changeAccount(page, id) {
  await page.evaluate((key, session) => {
    if (session) localStorage.setItem(key, JSON.stringify(session));
    else localStorage.removeItem(key);
    const channel = new BroadcastChannel(key);
    channel.postMessage({ event: session ? 'SIGNED_IN' : 'SIGNED_OUT', session });
    channel.close();
  }, authKey, id ? session(id) : null);
}
let page;
try {
  page = await newPage();
  await page.goto(base + '/saved');
  await see(page, 'ჯერ არაფერი');
  assert.equal(batches.length, 0);
  const tab = await newPage();
  await tab.evaluate(key => localStorage.setItem(key, JSON.stringify([1, 1, 'bad', -2, 999, ...Array.from({ length: 82 }, (_, i) => i + 2)])), guestKey);
  await page.bringToFront();
  await see(page, 'card-83');
  await see(page, 'card-1');
  assert.deepEqual(batches.map(batch => batch.length), [80, 4]);
  assert.equal(await contains(page, 'card-999'), false);
  await page.click('button[aria-label="სერვისის შენახვის გაუქმება"]');
  await page.waitForFunction(key => !JSON.parse(localStorage.getItem(key)).includes(83), {}, guestKey);
  await tab.evaluate(key => localStorage.setItem(key, '[400]'), guestKey);
  await see(page, 'card-400');
  await tab.close();
  console.log('Guest saves, batches, inactive items, cross-tab changes passed');

  profileFailure = true;
  await changeAccount(page, 'alice');
  await see(page, 'პროფილი ვერ ჩაიტვირთა');
  assert.equal(await contains(page, 'card-400'), false);
  profileFailure = false;
  await click(page, 'ხელახლა ცდა');
  await see(page, 'note-901');
  assert.deepEqual(profiles, ['alice', 'alice']);
  failSaved = true;
  await page.click('button[aria-label="სერვისის შენახვის გაუქმება"]');
  await see(page, 'განახლება ვერ მოხერხდა');
  assert.equal(await contains(page, 'card-901'), true);
  failSaved = false;
  await page.click('button[aria-label="სერვისის შენახვის გაუქმება"]');
  await page.waitForFunction(() => !document.body.innerText.includes('note-901'));
  await see(page, 'note-902');
  await changeAccount(page, null);
  await see(page, 'card-400');
  await changeAccount(page, 'bob');
  await see(page, 'note-703');
  assert.equal(await contains(page, 'note-902'), false);
  slowProfile = true;
  await changeAccount(page, 'alice');
  await sleep(180);
  await changeAccount(page, 'bob');
  await sleep(900);
  assert.equal(await contains(page, 'note-703'), true);
  assert.equal(await contains(page, 'note-902'), false);
  slowProfile = false;
  await page.goto(base + '/dashboard/saved-services');
  await see(page, 'note-703');
  const catalogue = await newPage();
  await catalogue.goto(base + '/services');
  await see(catalogue, 'card-704');
  await catalogue.waitForSelector('button[aria-label="პროფილის მენიუ"]');
  await catalogue.locator('button[aria-label="სერვისის შენახვა"]').click();
  await catalogue.waitForSelector('button[aria-label="სერვისის შენახვის გაუქმება"]');
  await page.bringToFront();
  await see(page, 'note-704');
  assert.deepEqual(account.bob, [703, 704]);
  assert.deepEqual(account.alice, [902]);
  await catalogue.close();
  console.log('Profile failure/retry, failed delete, logout, account switch, delayed response and dashboard passed');

  await page.goto(base + '/chat?room=first');
  await see(page, 'first-150-msg');
  assert.ok(await page.evaluate(() => {
    const message = [...document.querySelectorAll('div')].find(node => node.textContent === 'first-150-msg');
    const box = message.getBoundingClientRect();
    return box.top > 0 && box.bottom < window.innerHeight;
  }), 'latest message visible immediately');
  assert.deepEqual(peers, [['first', 'second']]);
  assert.equal(await contains(page, 'first-50-msg'), false);
  await click(page, 'ძველი შეტყობინებები');
  await see(page, 'first-1-msg');
  assert.ok(older);
  const input = 'input[placeholder="მესიჯის დაწერა..."]';
  await page.type(input, 'draft-151');
  await page.click('button[aria-label="გაგზავნა"]');
  await see(page, 'შეტყობინება ვერ გაიგზავნა');
  assert.equal(await page.$eval(input, node => node.value), 'draft-151');
  failSend = false;
  await page.click('button[aria-label="გაგზავნა"]');
  await see(page, 'draft-151');
  assert.equal(await page.$eval(input, node => node.value), '');
  slowRoom = true;
  await page.goto(base + '/chat?room=first');
  await see(page, 'Room-second');
  await click(page, 'Room-second');
  await see(page, 'second-1-msg');
  await sleep(850);
  assert.equal(await contains(page, 'first-150-msg'), false);
  await page.setViewport({ width: 375, height: 812 });
  await page.waitForSelector('[aria-label="ჩატების სია"]');
  await page.click('[aria-label="ჩატების სია"]');
  await see(page, 'Room-first');
  console.log('Chat batches, 150 messages, cursor ties, failed send, delayed navigation and mobile back passed');
  await changeAccount(page, null);
  await page.setViewport({ width: 1300, height: 800 });
  await page.goto(base + '/register?type=mechanic');
  const loginFields = async () => {
    await page.waitForSelector('#email');
    await page.type('#email', 'new-user@example.invalid');
    await page.type('#password', 'fixture-password');
  };
  await loginFields();
  await page.type('#phone', '555000000');
  await page.click('form button[type=submit]');
  await page.waitForFunction(() => location.pathname === '/login');
  assert.equal(registration.account_type, 'mechanic');
  assert.deepEqual(writes, []);
  await loginFields();
  await page.click('form button[type=submit]');
  await page.waitForSelector('button[aria-label="პროფილის მენიუ"]');
  assert.deepEqual(writes, ['profiles', 'mechanic_profiles']);
  assert.equal(newProfile.role, 'mechanic');
  assert.equal(newProfile.phone, '555000000');
  assert.deepEqual(errors, []);
  console.log('Registration awaiting confirmation, sign-in and mechanic profile initialization passed');

  const dashboardAs = async (id, route) => {
    await page.evaluate((key, data) => localStorage.setItem(key,JSON.stringify(data)),authKey,session(id));
    await page.goto(base+'/dashboard/'+route);
  };
  await dashboardAs('alice','profile');
  await page.waitForFunction(()=>[...document.querySelectorAll('input')].some(input=>input.value==='Private alice'));
  await dashboardAs('bob','bookings');
  await see(page,'Fixture repair');
  await dashboardAs('operator','admin/users');
  await see(page,'contact@example.invalid');
  await click(page,'რედაქტირება');
  await page.waitForFunction(()=>[...document.querySelectorAll('input')].some(input=>input.value==='contact@example.invalid'));
  await dashboardAs('operator','admin/saved-services');
  await see(page,'contact@example.invalid');
  assert.deepEqual(errors, []);
  console.log('Private profile, mechanic bookings, admin contact editing and saved-service emails passed');
} catch (error) {
  console.error(errors.slice(0, 5), page?.url(), await page?.evaluate(() => document.body.innerText.slice(0, 500)));
  throw error;
} finally {
  await browser.close();
  preview.close();
}
