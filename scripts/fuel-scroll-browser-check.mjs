// Check the complete fuel overview on small screens, without horizontal swiping.
import puppeteer from 'puppeteer';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({headless:true});
const base = process.env.FUEL_CHECK_URL ?? 'http://localhost:4180';
try {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', req => /google-analytics|googletagmanager|doubleclick/.test(req.url()) ||
    !['GET', 'HEAD','OPTIONS'].includes(req.method()) ? req.abort() : req.continue());
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewport({width,height:844});
    await page.goto(base+'/fuel-importers/', {waitUntil:'networkidle2'});
    const view = await page.evaluate(() => {
      const links = label => [...document.querySelectorAll('[aria-label="'+label+'"] a')].map(e => {
        const r = e.getBoundingClientRect();
        return {top:r.top, left:r.left, right:r.right, bottom:r.bottom, clipped:e.scrollWidth > e.clientWidth+1};
      });
      const h1=document.querySelector('main h1');
      return {tariffs:links('ფასის ტიპი'), grades:links('საწვავის ტიპი'), width:document.documentElement.scrollWidth,
        wrapped:h1.scrollWidth<=h1.clientWidth && h1.scrollHeight<=h1.clientHeight};
    });
    assert.equal(view.width,width);
    assert.ok(view.wrapped);
    const [a,b] = view.tariffs;
    assert.equal(a.top,b.top);
    assert.ok(a.right<=b.left && b.right<=width);
    assert.equal(view.grades.length,6);
    assert.ok(view.grades.every(g=>g.left>=0 && g.right<=width && g.bottom<710 && !g.clipped), JSON.stringify(view));
    assert.equal(new Set(view.grades.map(g=>g.top)).size,width>=1024?1:2);
  }
  console.log('Five viewport widths passed. All six prices and the full heading fit without scrolling sideways.');
} finally {await browser.close()}
