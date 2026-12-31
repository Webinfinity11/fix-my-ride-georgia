// node scripts/service-detail-browser-check.mjs dist [previous-dist]
// No live traffic. Exercise a prerendered listing and SPA navigation with local data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'cheerio';
import puppeteer from 'puppeteer';
import { createPreviewServer } from './preview-static.mjs';

const route = '/service/100-bolze-shemotsmeba';
const browser = await puppeteer.launch({ headless: true });
const errors = [];
const comparisons = new Map();
const builds = [['after', process.argv[2] || 'dist']];
if (process.argv[3]) builds.unshift(['before', process.argv[3]]);

async function check(label, directory) {
  const server = createPreviewServer(directory);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const $ = load(readFileSync(join(directory, route, 'index.html')));
    const { service } = JSON.parse($('#service-initial-data').text());
    assert.equal($('link[rel=canonical]').attr('href'), 'https://fixup.ge' + route);
    assert.equal($('h1').length, 1);
    for (const width of [375, 1440]) {
      const page = await browser.newPage();
      page.setDefaultTimeout(12000);
      await page.setViewport({width, height:width === 375 ? 812 : 900});
      await page.setCacheEnabled(false);
      await page.setRequestInterception(true);
      const requests = [];
      let offline = false;
      const listing = {
        ...service, mechanic_id:service.mechanic.id, service_categories: service.category,
        mechanic_profiles:{ ...service.mechanic, profiles:service.mechanic },
      };
      const other = { ...listing, id:99999, name:'Sample', photos:['/photo1.jpg','/photo2.jpg'],
        mechanic_profiles: {profiles:{...service.mechanic, phone:'555000000'}},
      };
      page.on('pageerror', err => errors.push(err.message));
      page.on('request', async req => {
        const url = new URL(req.url());
        if (req.resourceType() === 'image' && (url.origin !== origin || url.pathname.startsWith('/photo'))) {
          return req.respond({ contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="gray"/></svg>' });
        }
        if (url.origin === origin) return req.continue();
        if (!/^\/(rest|functions)\/v1\//.test(url.pathname)) return req.abort();
        const headers = {'access-control-allow-origin':'*','access-control-allow-headers':req.headers()['access-control-request-headers'] || '*',
          'access-control-allow-methods':'GET,OPTIONS,POST,HEAD','access-control-expose-headers':'content-range','content-range':'0-0/1'};
        if (req.method() === 'OPTIONS') return req.respond({ headers });
        let body = [];
        if (url.pathname.endsWith('/mechanic_services')) {
          const params = url.searchParams;
          requests.push(params);
          if (params.get('id') === 'eq.100') {
            if (offline) return req.respond({status:400, headers, contentType:'application/json', body:'{"message":"fixture"}'});
            body = [listing];
          } else if (params.get('select') === 'id,name,slug') body = [{id:99999,name:'Sample',slug:'legacy'}];
          else if (params.has('id') || params.has('or')) body = [other];
        }
        if (url.pathname.endsWith('/fuel-prices')) body = {data:{companies:[]}};
        return req.respond({headers, contentType:'application/json',body:JSON.stringify(body)});
      });
      if (process.env.DETAIL_SLOW) {
        await page.emulateNetworkConditions({download:500000,upload:200000,latency:100});
        await page.emulateCPUThrottling(3);
      }
      await page.goto(origin + route, { waitUntil:'domcontentloaded' });
      await page.waitForNetworkIdle({idleTime:650, timeout:25000});
      await page.addStyleTag({ content:'*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}' });
      await page.evaluate(() => document.fonts.ready);
      const {js, start, ...content} = await page.evaluate(() => {
        const resources = performance.getEntriesByType('resource');
        return {
          title:document.title, h1:document.querySelector('main h1')?.textContent,
          links:Array.from(document.querySelectorAll('main a[href]'), a => a.getAttribute('href')).sort(),
          js:resources.filter(r=>r.name.endsWith('.js')).reduce((sum,r)=>sum+r.encodedBodySize,0),
          start:Math.round(resources.find(r=>r.name.includes('/mechanic_services?') && new URL(r.name).searchParams.get('id') === 'eq.100')?.startTime),
        };
      });
      console.log({label,width,js,start,links:content.links.length});
      assert.ok(content.h1?.includes(service.name));
      assert.equal(requests.filter(p=>p.get('id') === 'eq.100').length,1);
      if (process.env.DETAIL_SHOTS) await page.screenshot({path:join(process.env.DETAIL_SHOTS,label+'-'+width+'.png')});
      if (comparisons.has(width)) assert.deepEqual(content, comparisons.get(width));
      comparisons.set(width, content);
      if (label === 'after' && width === 1440 && !process.env.DETAIL_SLOW) {
        const go = async path => {
          requests.length = 0;
          await page.goto(origin + path, { waitUntil:'domcontentloaded' });
          await page.waitForNetworkIdle({idleTime:550});
        };
        await go('/service/99999-old?src=test');
        assert.equal(page.url(),origin+'/service/99999-sample?src=test');
        assert.equal(requests.filter(p=>p.get('id')==='eq.99999').length,1);
        await page.click('button[aria-label="შემდეგი ფოტო"]');
        await page.waitForFunction(()=>document.body.textContent.includes('02 / 02'));
        const byLabel = async label => page.evaluate(text => {
          const button = [...document.querySelectorAll('button')].find(b => b.textContent.includes(text));
          if (!button) throw Error('missing button '+text);
          button.click();
        },label);
        await byLabel('გადიდება');
        await page.waitForSelector('.fixed.inset-0 img[src*="photo2"]');
        await page.keyboard.press('Escape');
        await page.waitForSelector('.fixed.inset-0 img[src*="photo2"]', {hidden:true});
        await byLabel('დაურეკე ხელოსანს');
        await page.waitForSelector('a[href="tel:555000000"]');
        await go('/service/legacy');
        assert.equal(page.url(),origin+'/service/99999-sample');
        assert.equal(requests.filter(p=>p.get('select')==='id,name,slug').length,1);
        offline = true;
        await go(route);
        await page.waitForSelector('[data-catalogue-error]');
        assert.ok((await page.$eval('main h1', h=>h.textContent)).includes(service.name));
        offline = false;
        await page.click('[data-catalogue-error] button');
        await page.waitForSelector('[data-catalogue-error]', {hidden:true});
        for (const path of ['/search', '/services', '/service-search']) {
          await go(path+'?q='+encodeURIComponent('დიაგნოსტიკა თბილისში'));
          assert.ok(requests.some(p=>p.getAll('or').length === 2 && p.get('or').includes('category_id.in.(17)')),path);
          await page.waitForSelector('main a[href*="/service/99999-sample"]');
        }
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {
    server.close();
  }
}

try {
  for (const build of builds) await check(...build);
} finally {
  await browser.close();
}
