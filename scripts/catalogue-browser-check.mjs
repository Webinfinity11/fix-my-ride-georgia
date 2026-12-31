// node scripts/catalogue-browser-check.mjs dist [previous-dist]
// Real local assets and deterministic mock listings. No live API or analytics.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { load } from 'cheerio';
import puppeteer from 'puppeteer';
import { createPreviewServer } from './preview-static.mjs';

const browser = await puppeteer.launch({headless:true});
const builds = [];
const errors = [];
const cards = 'main a[href*="/service/"][href*="-sample-"]';
const input = 'main form[role="search"] input';
const rows = Array.from({length:50}, (_,i) => ({
  id:10001+i, name:'Sample '+(i+1), mechanic_id:'m'+i, photos:[], city:'თბილისი',
  service_categories:{id:17,name:'დიაგნოსტიკა'}, mechanic:{first_name:'Test'},
  mechanic_profiles:{profiles:{first_name:'Test'}}, on_site_service:i%2===0,
}));
async function addBuild(label,dir) {
  const server = createPreviewServer(resolve(dir));
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const origin = 'http://127.0.0.1:'+server.address().port;
  const $ = load(readFileSync(join(dir,'services/index.html')));
  assert.equal($('h1').length,1);
  assert.equal($('link[rel=canonical]').attr('href'),'https://fixup.ge/services');
  builds.push({server,label,origin,links:$('main a[href]').toArray().map(a=>a.attribs.href).sort()});
}

async function setup({origin},width) {
  const page = await browser.newPage();
  const calls = [];
  let release, notify;
  const held = new Promise(done => { release = done; });
  const pending = new Promise(done => { notify = done; });
  page.setDefaultTimeout(15000);
  await page.setViewport({width,height:width === 375 ? 812 : 900});
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on('pageerror', e=>errors.push(e.message));
  page.on('request', async request => {
    const url = new URL(request.url());
    if (url.origin===origin) return request.continue();
    if (!/^\/(rest|functions)\/v1\//.test(url.pathname)) return request.abort();
    const headers = {'access-control-allow-origin':'*','access-control-allow-headers':request.headers()['access-control-request-headers'] || '*',
      'access-control-allow-methods':'GET,OPTIONS,POST,HEAD','access-control-expose-headers':'content-range','content-range':'0-23/50'};
    if (request.method()==='OPTIONS') return request.respond({headers});
    let body = [];
    const params = url.searchParams;
    const select = params.get('select') || '';
    if (url.pathname.endsWith('/mechanic_services')) {
      if (select==='city') body = [{city:'თბილისი'},{city:'ბათუმი'}];
      else if (params.get('id')?.startsWith('eq.')) {
        body = rows.filter(r=>r.id===Number(params.get('id').slice(3)));
      } else if (select.startsWith('id,mechanic_id,is_vip_active')) {
        calls.push({type:'inventory',match:params.get('or')});
        if (params.get('or')?.includes('holdrequest')) {
          notify();
          await held;
        }
        body = rows.filter(r=>!params.has('on_site_service') || r.on_site_service).map(({id,mechanic_id})=>({id,mechanic_id}));
      } else if (params.get('id')?.startsWith('in.')) {
        const ids = params.get('id').match(/\d+/g).map(Number);
        calls.push({type:'cards',match:params.get('or')});
        body = rows.filter(row=>ids.includes(row.id));
      } else if (select.includes('service_categories(')) {
        calls.push({type:'sort'});
        body = rows.slice(0,24);
      }
    }
    if (url.pathname.endsWith('/fuel-prices')) body={data:{companies:[]}};
    return request.respond({headers, contentType:'application/json',body:JSON.stringify(body)});
  });
  await page.evaluateOnNewDocument(selector=>{
    sessionStorage.setItem('fixup-service-rotation','test-seed');
    new MutationObserver((_, observer)=>{
      if (document.querySelector(selector)) {
        observer.disconnect();
        requestAnimationFrame(()=>{window.liveCardsAt=Math.round(performance.now());});
      }
    }).observe(document,{childList:true,subtree:true});
  },cards);
  return {page,calls,release,pending};
}

async function measure(build,width,run) {
  const {page,calls} = await setup(build,width);
  try {
    if (process.env.CATALOGUE_SLOW) {
      await page.emulateNetworkConditions({download:500000,upload:200000,latency:100});
      await page.emulateCPUThrottling(3);
    }
    await page.goto(build.origin+'/services',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.liveCardsAt);
    await page.waitForNetworkIdle({idleTime:450});
    await page.evaluate(()=>document.fonts.ready);
    const stats = await page.evaluate(()=>{
      const images = performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin+'/') && /\.(webp|jpg|png|svg)$/.test(r.name));
      return {ready:window.liveCardsAt,images:images.length,bytes:images.reduce((a,b)=>a+b.encodedBodySize,0),
        overflow:document.documentElement.scrollWidth-innerWidth, missing:[...document.querySelectorAll('main img')].filter(img=>{
          const r=img.getBoundingClientRect();
          return r.left>=0 && r.right<=innerWidth && r.top<innerHeight && !img.naturalWidth && r.width>0;
        }).length};
    });
    console.log(build.label,width,stats);
    assert.equal(stats.overflow,0);
    assert.equal(stats.missing,0);
    assert.deepEqual(calls.map(r=>r.type),['inventory','cards']);
    if (!run && process.env.CATALOGUE_CAPTURES) {
      await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'});
      writeFileSync(join(process.env.CATALOGUE_CAPTURES,build.label+width+'.png'),await page.screenshot());
    }
  } finally {await page.close();}
}

async function interactions(build) {
  const {page,calls,release,pending}=await setup(build,375);
  const waitCards = n => page.waitForFunction((s,n)=>document.querySelectorAll(s).length===n,{},cards,n);
  const list = () => page.$$eval(cards,links=>links.map(link=>link.pathname));
  const button = text => page.evaluate(text=>{
    const button = [...document.querySelectorAll('main button')].find(b=>b.textContent.startsWith(text));
    if (!button) throw new Error('Missing control '+text);
    button.click();
  },text);
  try {
    await page.goto(build.origin+'/services?q='+encodeURIComponent('დიაგნოსტიკა'));
    await waitCards(24);
    for (const r of calls) assert.match(r.match,/category_id.in.\(17\)/);
    for (const strip of ['nav','[role=group]']) {
      const selector = 'main '+strip+' img[data-strip-src]';
      await page.$$eval(selector,nodes=>nodes.at(-1).scrollIntoView({inline:'end',behavior:'instant'}));
      await page.waitForFunction(s=>[...document.querySelectorAll(s)].at(-1)?.naturalWidth>0,{},selector);
    }
    await button('მეტის ჩვენება');
    await waitCards(48);
    const previous = await list();
    assert.equal(new Set(previous).size,48);
    assert.equal(calls.length,3);
    await page.evaluate(s=>document.querySelectorAll(s)[32].scrollIntoView({block:'center',behavior:'instant'}),cards);
    await page.mouse.wheel({deltaY:12});
    await page.waitForNetworkIdle({idleTime:300});
    const offset = await page.evaluate(()=>scrollY);
    assert.ok(offset>1000);
    await page.click('main a[href="'+previous[32]+'"]');
    await page.waitForSelector('[data-service-page-id]');
    await page.goBack();
    await waitCards(48);
    await page.waitForFunction(y=>Math.abs(scrollY-y)<12,{},offset);
    assert.deepEqual(await list(),previous);
    assert.equal(calls.length,3);
    await button('სულ გასუფთავება');
    await waitCards(24);
    await page.waitForNetworkIdle({idleTime:300});
    assert.deepEqual(calls.slice(3).map(r=>r.type),['inventory','cards']);
    assert.equal(await page.$eval(input,e=>e.value),'');
    await page.goBack();
    await waitCards(48);
    assert.equal(await page.$eval(input,e=>e.value),'დიაგნოსტიკა');
    assert.deepEqual(await list(),previous);
    await page.goForward();
    await waitCards(24);
    assert.equal(calls.length,5);
    await page.click('[aria-label="დამატებითი ფილტრები"]');
    await page.click('#additional-service-filters [role=checkbox]');
    await page.waitForFunction(()=>location.search==='?onSite=true' && document.body.innerText.includes('25 სერვისი'));
    await button('გაფილტვრა');
    await page.waitForNetworkIdle({idleTime:350});
    assert.equal(calls.length,7,'apply did not repeat the automatic filter request');
    await page.type(input,'motor');
    assert.equal(calls.length,7);
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>location.search.includes('q=motor'));
    await page.waitForNetworkIdle({idleTime:350});
    assert.equal(calls.length,9);
    await page.focus(input);
    await page.keyboard.press('End');
    await page.type(input,'holdrequest');
    await page.keyboard.press('Enter');
    await Promise.race([pending, delay(10000,null,{ref:false}).then(()=>assert.fail('Search did not start'))]);
    await page.goBack();
    await waitCards(24);
    assert.equal(await page.$eval(input,e=>e.value),'motor');
    release();
    await page.goForward();
    await page.waitForFunction(()=>location.search.includes('holdrequest'));
    await page.waitForNetworkIdle({idleTime:400});
    await waitCards(24);
    assert.equal(calls.length,12,'unfinished searches must reload when revisited');
    assert.equal(await page.evaluate(()=>window.dataLayer.some(e=>String(e[1]).startsWith('fixup_load_'))),false);
    await page.goto(build.origin+'/services?q=motor&city='+encodeURIComponent('თბილისი')+'&district='+encodeURIComponent('ვაკე'));
    await waitCards(24);
    await page.click('[aria-label="თბილისი წაშლა"]');
    await page.waitForFunction(()=>location.search==='?q=motor');
    await waitCards(24);
    await page.$eval('main [role=combobox]',button=>{
      button.scrollIntoView({block:'center',behavior:'instant'});
      button.focus();
    });
    await page.keyboard.press('Enter');
    await page.locator('::-p-aria(ახალი → ძველი[role="option"])').click();
    await page.waitForFunction(()=>document.querySelector('main [role=combobox]')?.textContent.includes('ახალი'));
    await page.waitForNetworkIdle({idleTime:350});
    assert.equal(calls.at(-1).type,'sort');
    await waitCards(24);
    assert.equal(await page.$('#fixup-update-notice'),null);
    console.log('Passed search, filters, pagination, Back/Forward, scroll and deferred images');
  } finally {release();await page.close();}
}
try {
  await addBuild('after',process.argv[2] || 'dist');
  if (process.argv[3]) {
    await addBuild('before',process.argv[3]);
    assert.deepEqual(builds[0].links,builds[1].links);
  }
  if (!process.env.CATALOGUE_MEASURE_ONLY) await interactions(builds[0]);
  for (const width of [375,1440]) {
    for (let run=0;run<Number(process.env.CATALOGUE_RUNS || 1);run++) {
      for (const build of run%2 ? builds : builds.slice().reverse()) await measure(build,width,run);
    }
  }
  assert.deepEqual(errors,[]);
} finally {
  builds.forEach(b=>b.server.close());
  await browser.close();
}
