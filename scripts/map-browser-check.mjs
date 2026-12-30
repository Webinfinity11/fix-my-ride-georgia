// Local Chrome with deterministic service rows and tile placeholders. No external requests.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { load } from 'cheerio';
import { gzipSync } from 'node:zlib';
import puppeteer from 'puppeteer';
import { createPreviewServer } from './preview-static.mjs';

const dist = resolve(process.argv[2] || 'dist');
const server = createPreviewServer(dist);
await new Promise(done => server.listen(0, '127.0.0.1', done));
let origin = 'http://127.0.0.1:' + server.address().port;
const versions = {after:{dist,origin}};
const previous = process.argv[3] && createPreviewServer(resolve(process.argv[3]));
if (previous) {
  await new Promise(done=>previous.listen(0,'127.0.0.1',done));
  versions.before = {dist:resolve(process.argv[3]), origin:'http://127.0.0.1:'+previous.address().port};
}
const browser = await puppeteer.launch({ headless: true });
const errors = [];
const categories = [{id: 1, name: 'დიაგნოსტიკა'}, {id: 2, name: 'ზეთის შეცვლა'}];
const rows = Array.from({length: 494}, (_, i) => ({
  id: i+1, name: 'სერვისი ' + (i+1), description: 'მომსახურება', city: i%5 ? 'თბილისი' : 'ბათუმი',
  latitude: i%5 ? 41.715 + (i%23-11)*0.008 : 41.65, longitude: i%5 ? 44.827 + (Math.floor(i/23)-11)*0.013 : 41.638,
  photos: [], mechanic_id: 'm'+i, mechanic: { id: 'm'+i, first_name: 'Test', last_name: 'User' },
  category_id: i%2+1, service_categories: categories[i%2],
}));
const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGz0AAAAASUVORK5CYII=', 'base64');
const pin = '.leaflet-marker-pane .leaflet-marker-icon';
async function setup(width, state = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 812 });
  await page.setCacheEnabled(false);
  page.on('pageerror', err => errors.push(err.message.slice(0, 150)));
  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin === origin && url.pathname.startsWith('/fuel-company-logos/')) return request.continue();
    if (request.resourceType() === 'image') return request.respond({contentType: 'image/png',body: tile});
    if (url.origin === origin) return request.continue();
    if (!url.pathname.startsWith('/rest/v1/')) return request.abort();
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Content-Range' };
    if (request.method() === 'OPTIONS') return request.respond({headers});
    const table = url.pathname.split('/').pop();
    let data = [];
    if (table === 'service_categories') data = categories;
    if (table === 'mechanic_services') {
      if (url.searchParams.has('latitude')) {
        state.reads = (state.reads ?? 0) + 1;
        if (state.fail) return request.respond({status: 400,headers,body: '{"message":"offline"}'});
        const offset = Number(url.searchParams.get('offset') ?? 0);
        const limit = Number(url.searchParams.get('limit') ?? 1000);
        data = (state.rows ?? rows).slice(offset,offset+limit);
      } else data = [{city:'თბილისი'},{city:'ბათუმი'}];
    }
    headers['Content-Range'] = '0-' + (data.length - 1) + '/' + data.length;
    return request.respond({headers,contentType:'application/json',body: JSON.stringify(data)});
  });
  return page;
}
async function measure(path,width) {
  const page = await setup(width);
  await page.evaluateOnNewDocument(selector => {
    new MutationObserver((_, observer) => {
      if (document.querySelector(".leaflet-container")?._leaflet_id && document.querySelector(selector)) {
        observer.disconnect();
        requestAnimationFrame(()=>requestAnimationFrame(()=>{ window.pinTime = Math.round(performance.now()); }));
      }
    }).observe(document,{childList:true,subtree:true});
  },pin);
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.pinTime, {timeout:20000});
  await page.waitForNetworkIdle({idleTime:300});
  const result = await page.evaluate(selector => {
    return {ms:window.pinTime, nodes:document.querySelectorAll('*').length, pins:document.querySelectorAll(selector).length,
      cards:document.querySelectorAll('.sidebar-scroll-container a[href*="/service/"]').length,overflow:document.documentElement.scrollWidth-innerWidth};
  },pin);

  await page.close();
  return result;
}

async function stationLogos(width) {
  const page = await setup(width);
  try {
    await page.goto(origin + '/map/stations', {waitUntil:'domcontentloaded'});
    await page.waitForSelector('.station-pin img', {timeout:12000});
    for (let step = 0; step <= 4; step++) {
      if (step) await page.click('.leaflet-control-zoom-out');
      await page.waitForNetworkIdle({idleTime:400});
      const logos = await page.$$eval('.station-pin img', images => images.map(image => {
        const outer = image.closest('.station-pin').getBoundingClientRect();
        const inner = image.getBoundingClientRect();
        return {
          logo: image.getAttribute('src'), natural: image.naturalWidth,
          width: inner.width, height: inner.height,
          inside: inner.left >= outer.left && inner.top >= outer.top &&
            inner.right <= outer.right && inner.bottom <= outer.bottom,
        };
      }));
      assert.ok(logos.length > 0);
      for (const logo of logos) {
        assert.ok(logo.natural > 1 && logo.inside && logo.width === 22 && logo.height === 22,
          JSON.stringify({width, step, logo}));
      }
    }
  } finally { await page.close(); }
}

async function interactions() {
  for (const width of [1280,375]) await stationLogos(width);
  const state = { fail: true };
  const page = await setup(375,state);
  page.setDefaultTimeout(12000);
  const waitLive = () => page.waitForFunction(() =>
    document.querySelector(".leaflet-container")?._leaflet_id && document.querySelector(".fixup-pin"));
  const count = n => page.waitForFunction(expected =>
    document.querySelector('.fixup-map')?.dataset.mapCount === String(expected),{},n);
  const press = async text => {
    await page.waitForFunction(t => [...document.querySelectorAll('button')].some(b => b.innerText.trim() === t),{},text);
    await page.evaluate(t => [...document.querySelectorAll('button')].find(b => b.innerText.trim() === t).click(),text);
  };
  const changeSearch = async (selector,term) => {
    await page.$eval(selector, input => { input.focus(); input.select(); });
    await page.keyboard.press('Backspace');
    if (term) await page.keyboard.type(term);
    assert.equal(await page.$eval(selector,input=>input.value),term);
  };
  const noOverflow = async () => {
    const size = await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
    assert.equal(size[0],size[1], 'horizontal overflow '+size.join('/'));
  };
  try {
    await page.goto(origin+'/map',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('[data-map-error] button');
    state.fail = false;
    await page.click('[data-map-error] button');
    await waitLive();
    await count(494);
    assert.equal(state.reads,2);
    assert.equal(await page.$$eval('[data-map-links] a',nodes=>new Set(nodes.map(n=>n.href)).size),494);
    assert.equal(await page.$$eval('.sidebar-scroll-container a[href*="/service/"]',nodes=>nodes.length),0);
    assert.ok(await page.$('.pin-count'));
    await page.evaluate(()=>document.querySelector('.pin-count').click());
    await page.waitForSelector('.service-pin');
    await page.waitForFunction(()=>!document.querySelector('.leaflet-zoom-anim'));
    await page.evaluate(()=>{
      window.savedPin = document.querySelector('.service-pin').parentElement;
      window.savedPin.click();
    });
    await page.waitForSelector('.leaflet-popup a[href^="/service/"]');
    await page.waitForSelector('.fixup-pin.is-selected');
    assert.ok(await page.evaluate(()=>window.savedPin.isConnected));
    await page.click('[data-map-list]');
    await page.waitForSelector('[data-map-service]');
    assert.equal(await page.$$eval('[data-map-service]',nodes=>nodes.length),20);
    await changeSearch('[role="dialog"] input','#411');
    await count(1);
    await page.locator('[data-map-service]').click();
    await page.waitForSelector('.leaflet-popup a[href^="/service/411-"]');
    await page.waitForSelector('[role="dialog"]',{hidden:true});
    assert.equal(state.reads,2);
    await page.setViewport({width:1280,height:812});
    const desktop = '.sidebar-scroll-container a[href*="/service/"]';
    await page.waitForSelector(desktop);
    await changeSearch('main input[type="text"]','');
    await count(494);
    await page.waitForSelector('[data-more-pins]');
    assert.equal(await page.$$eval(desktop,nodes=>nodes.length),12);
    await page.click('[data-more-pins]');
    await page.waitForFunction(s=>document.querySelectorAll(s).length===24,{},desktop);
    await page.waitForSelector('.pin-count');
    await page.evaluate(()=>document.querySelector('.pin-count').click());
    await page.waitForSelector('.pin-choice');
    await page.waitForFunction(()=>!document.querySelector('.leaflet-pan-anim'));
    await page.click('.pin-choice');
    await page.waitForSelector('.leaflet-popup a[href^="/service/"]');
    await page.click('[data-map-city]');
    await press('ბათუმი');
    await count(99);
    await page.click('[data-map-category]');
    await press('დიაგნოსტიკა');
    await count(50);
    assert.equal(state.reads,2);
    await page.click('[aria-label="გასუფთავება"]');
    await count(494);
    await page.click('main a[href="/map/chargers"]');
    await page.waitForSelector('main a[href="/map/chargers"][aria-current="page"]');
    await waitLive();
    const allChargers = await page.$eval('.fixup-map',el=>Number(el.dataset.mapCount));
    await press('სწრაფი');
    await page.waitForFunction(total=>{
      const count = Number(document.querySelector('.fixup-map').dataset.mapCount);
      return count > 0 && count < total;
    },{},allChargers);
    await page.waitForFunction(()=>!document.querySelector('.service-pin'));
    await page.click('main a[href="/map/stations"]');
    await page.waitForSelector('main a[href="/map/stations"][aria-current="page"]');
    await waitLive();
    await page.click('main button:has(img[alt="SOCAR"])');
    await page.waitForFunction(()=>document.querySelector('.fixup-map').dataset.mapCount > 0);
    await page.click('main a[href="/map"]');
    await count(494);
    assert.equal(state.reads,2);
    for (const width of [320,375,390,768,1280]) {
      await page.setViewport({width,height:812});
      await page.waitForNetworkIdle({idleTime:200});
      await noOverflow();
    }
    state.rows = Array.from({length:1001},(_,i)=>({...rows[i%rows.length],id:i+1}));
    state.reads = 0;
    await page.goto(origin+'/map',{waitUntil:'domcontentloaded'});
    await waitLive();
    await count(1001);
    assert.equal(state.reads,2);
    await changeSearch('main input[type="text"]','#1001');
    await count(1);
    assert.ok(await page.$('[data-map-links] a[href^="/service/1001-"]'));
    await changeSearch('main input[type="text"]','#9999');
    await count(0);
    await page.waitForFunction(()=>!document.querySelector('.fixup-pin'));
    assert.equal(state.reads,2);
    console.error('Passed 1001 results, empty state, retry, groups, same-location chooser, selection, filter counts, mobile search, paging, tab cache and widths.');
  } catch (error) {
    console.log(await page.evaluate(()=>({route: location.pathname, count:document.querySelector('.fixup-map')?.dataset.mapCount,
      queries:[...document.querySelectorAll('input')].map(input=>input.value), pins:document.querySelectorAll('.fixup-pin').length})));
    throw error;
  } finally { await page.close(); }
}

try {
  if (!process.env.MAP_MEASURE_ONLY) await interactions();
  if (!process.env.MAP_INTERACTIONS_ONLY) {
    const runs = Math.max(1, Number(process.env.MAP_RUNS || 1));
    const report = {};
    for (const path of ['/map','/map/chargers','/map/stations']) {
      const route = report[path] = {};
      const urls = {};
      for (const [key, version] of Object.entries(versions)) {
        const html = readFileSync(join(version.dist,path,'index.html'));
        const $ = load(html);
        urls[key] = new Set($('a[href^="/service/"]').toArray().map(a=>$(a).attr('href')));
        route[key] = {bytes:html.length, gzip:gzipSync(html).length, elements:$('*').length, links:urls[key].size};
        if (key==='after') {
          assert.equal($('.leaflet-marker-icon').length,0);
          assert.equal($('h1').length,1);
          if (path==='/map') assert.equal(urls[key].size,Number($('[data-map-count]').attr('data-map-count')));
        }
      }
      if (previous) assert.deepEqual(urls.after,urls.before);
      for (const width of [375,1280]) {
        const samples = {before:[], after:[]};
        const keys = Object.keys(versions);
        // Interleave both builds to reduce bias from changing machine load.
        for(let i=0;i<runs;i++) {
          for(const key of keys.reverse()) {
            origin = versions[key].origin;
            const result = await measure(path,width);
            samples[key].push(result);
            if (key==='after') {
              assert.equal(result.overflow,0);
              assert.ok(result.pins>0);
              assert.ok(result.cards <= (width<768 ? 0 : 12));
            }
          }
        }
        for(const key of keys) {
          const {nodes,pins,cards,overflow}=samples[key][0];
          const ms=samples[key].map(row=>row.ms);
          const median=[...ms].sort((a,b)=>a-b)[Math.floor(ms.length/2)];
          route[key]['width'+width]={ms,median,nodes,pins,cards,overflow};
          console.error(path,width,key,ms);
        }
      }
    }
    console.log(JSON.stringify(report,null,2));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
  previous?.close();
}
