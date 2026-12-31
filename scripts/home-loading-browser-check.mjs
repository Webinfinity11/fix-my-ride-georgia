// node scripts/home-loading-browser-check.mjs dist [previous-dist]
// Cold local profiles, real local assets, simulated external traffic. No live writes.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { load } from 'cheerio';
import puppeteer from 'puppeteer';
import { createPreviewServer } from './preview-static.mjs';

const browser = await puppeteer.launch({ headless: true });
const errors = [];
const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGz0AAAAASUVORK5CYII=', 'base64');
const input = 'form[role=search] input';
const versions = [];
async function version(label, dir) {
  const root = resolve(dir);
  const server = createPreviewServer(root);
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const html = readFileSync(join(root, 'index.html'));
  const $ = load(html);
  assert.equal($('html').attr('data-ssg'), '/');
  assert.equal($('h1').length, 1);
  assert.equal($('link[rel=canonical]').length, 1);
  const links = $('a[href]').toArray().map(a => a.attribs.href).sort();
  versions.push({ label, server, origin, root, links });
}

async function setup({origin}, width, hold) {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  await page.setViewport({width, height: width < 768 ? 812 : 900});
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', async request => {
    const url = new URL(request.url());
    if (url.origin === origin) {
      if (hold && url.pathname.startsWith('/assets/Index-')) await hold;
      return request.continue();
    }
    if (request.resourceType() === 'image') return request.respond({contentType:'image/png',body:tile});
    if (!/^\/(rest|functions)\/v1\//.test(url.pathname)) return request.abort();
    const headers = { 'access-control-allow-origin':'*','access-control-allow-headers':'*',
      'access-control-expose-headers':'content-range','content-range':'0-1/494' };
    if (request.method() === 'OPTIONS') return request.respond({headers});
    let payload = [];
    if (url.pathname.endsWith('mechanic_services') && url.searchParams.get('select') === 'city') {
      payload = [{city:'თბილისი'},{city:'ბათუმი'}];
    }
    if (url.pathname.endsWith('/fuel-prices')) payload = {data:{companies:[{name:'Sample',fuelPrices:[{fuelType:'Premium',price:3.5}]}]}};
    return request.respond({headers,contentType:'application/json',body:JSON.stringify(payload)});
  });
  await page.evaluateOnNewDocument(() => {
    new MutationObserver((_, observer) => {
      // The static search input is replaced at client mount. Detect the live
      // form through the React-bound controls by observing the root commit.
      const root = document.querySelector('#root');
      if (!root || !root.querySelector('form[role=search]')) return;
      if (!window.firstForm) window.firstForm = root.querySelector('form[role=search]');
      if (window.firstForm === root.querySelector('form[role=search]')) return;
      observer.disconnect();
      requestAnimationFrame(() => { window.formReady = Math.round(performance.now()); });
    }).observe(document,{childList:true,subtree:true});
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) window.lcpTime = Math.round(e.startTime);
    }).observe({type:'largest-contentful-paint',buffered:true});
  });
  return page;
}

async function checkInteractions(build) {
  let resume;
  const hold = new Promise(resolve => { resume = resolve; });
  const page = await setup(build,375,hold);
  try {
    await page.goto(build.origin + '/', {waitUntil:'domcontentloaded'});
    assert.equal(await page.$$eval('h1', nodes => nodes.length), 1);
    assert.equal(await page.$eval(input, el => el.form.action),build.origin + '/services');
    await page.type(input,'motor');
    resume();
    await page.waitForFunction(() => window.formReady);
    assert.deepEqual(await page.$eval(input, el => [el.value,el === document.activeElement,el.selectionStart]), ['motor',true,5]);
    await page.click('[aria-label="ძიების გასუფთავება"]');
    for (const selector of ['nav img[data-strip-src]', '[role=group] img[data-strip-src]']) {
      await page.$$eval(selector, imgs => imgs.at(-1).scrollIntoView({behavior:'instant',inline:'end',block:'nearest'}));
      await page.waitForFunction(s => document.querySelectorAll(s)[document.querySelectorAll(s).length - 1]?.naturalWidth > 0, {}, selector);
    }
    await page.click('.mobile-bottom-nav button[aria-label="მენიუ"]');
    await page.waitForSelector('[role=dialog]',{visible:true});
    await page.keyboard.press('Escape');
    await page.waitForSelector('[role=dialog]',{hidden:true});
    await page.type(input,'motor');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => location.pathname === '/services' && location.search === '?q=motor');
  } finally { resume(); await page.close(); }
}

async function measure(build,width,run) {
  const page = await setup(build,width);
  try {
    if (process.env.HOME_SLOW) {
      await page.emulateNetworkConditions({download: 500000, upload: 200000, latency: 100});
      await page.emulateCPUThrottling(3);
    }
    await page.goto(build.origin+'/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.formReady);
    await page.waitForNetworkIdle({idleTime:500});
    await page.evaluate(() => document.fonts.ready);
    const result = await page.evaluate(() => {
      const local = performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin+'/'));
      const images = local.filter(e=>/\.(png|webp|svg|jpg)$/.test(e.name));
      return { ready:window.formReady, lcp:window.lcpTime,
        scripts:local.filter(e=>e.name.endsWith('.js')).length,
        images:images.length,imageBytes:images.reduce((sum,e)=>sum+e.encodedBodySize,0),
        drawer:local.some(e=>e.name.includes('MobileDrawerMenu-')),
        overflow:document.documentElement.scrollWidth-innerWidth,
        alert:!!document.querySelector('#fixup-update-notice'),
        missing:[...document.querySelectorAll('main img')].filter(img=>{
          const r=img.getBoundingClientRect();
          return r.left >= 0 && r.right <= innerWidth && r.top < innerHeight && !img.naturalWidth &&
            img.closest('a,button')?.parentElement.getBoundingClientRect().right > r.left;
        }).length };
    });
    if (build.label==='after') {
      assert.equal(result.drawer,false);
      assert.equal(result.overflow,0);
      assert.equal(result.alert,false);
      assert.equal(result.missing,0);
      assert.ok(result.imageBytes < 900000);
    }
    if (!run && process.env.HOME_CAPTURES) {
      await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      writeFileSync(join(process.env.HOME_CAPTURES,build.label+width+'.png'),await page.screenshot());
    }
    console.log(build.label,width,JSON.stringify(result));
  } finally { await page.close(); }
}

try {
  await version('after', process.argv[2] || 'dist');
  if (process.argv[3]) {
    await version('before', process.argv[3]);
    assert.deepEqual(versions[0].links, versions[1].links);
  }
  if (!process.env.HOME_MEASURE_ONLY) await checkInteractions(versions[0]);
  for (const width of [375,1440]) {
    for (let run=0;run<Number(process.env.HOME_RUNS || 1);run++) {
      for (const build of run%2 ? versions : versions.slice().reverse()) await measure(build,width,run);
    }
  }
  assert.deepEqual(errors,[]);
} finally {
  for (const {server} of versions) server.close();
  await browser.close();
}
