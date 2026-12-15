// Run on the static build. Keep the essays readable with scripts disabled.
import assert from 'node:assert/strict';
import path from 'node:path';
import {launchBrowser} from './lib/browser.mjs';
import {startServer} from './lib/server.mjs';

const server = await startServer(path.resolve('dist'));
const {browser} = await launchBrowser();
const errors = [];
let checked = 0;

try {
  const {endpoints} = await (await fetch(server.baseUrl + '/.well-known/agent.json')).json();
  for (const [url, type] of [
    [endpoints.vision_md, 'text/markdown'],
    [endpoints.manifesto_md, 'text/markdown'],
    [endpoints.vision_pdf, 'application/pdf'],
    [endpoints.manifesto_pdf, 'application/pdf'],
    ['/docs/CoherenceAscent.lean', 'text/plain'],
    ['/data/genesis/Wake.lean', 'text/plain'],
  ]) {
    const res = await fetch(server.baseUrl + url);
    assert.equal(res.status, 200, url);
    assert.equal(res.headers.get('content-type').split(';')[0], type, url);
    assert.ok((await res.arrayBuffer()).byteLength > 0, url);
  }
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion', value:'reduce'}]);

  async function visit(route) {
    await page.goto(server.baseUrl + route);
    await page.evaluate(() => document.fonts.ready);
  }
  async function checkLayout(selector) {
    const problems = await page.evaluate(selector => {
      const issues = [];
      const box = document.querySelector(selector);
      if (!box || box.getBoundingClientRect().height < 150) return ['missing article'];
      if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('horizontal scroll');
      for (const el of box.querySelectorAll('h1,h2,h3,a,p,summary')) {
        const r = el.getBoundingClientRect();
        if (r.width && (r.left < -1 || r.right > innerWidth + 1)) issues.push(el.innerText);
      }
      return issues;
    }, selector);
    assert.deepEqual(problems, [], page.url() + ' at ' + page.viewport().width + 'px');
  }

  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewport({width, height: 820});
    await visit('/mission/#writings');
    await page.click('.theme-toggle');
    await checkLayout('.mission-story');
    for (const slug of ['manifesto','vision']) {
      const link = '.reading-links a[href$="/' + slug + '/"]';
      await Promise.all([page.waitForNavigation(), page.click(link)]);
      assert.equal(new URL(page.url()).pathname, '/' + slug + '/');
      await page.evaluate(() => document.fonts.ready);
      await page.focus('#contents');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.essay-index[open]');
      await checkLayout('.essay');
      const issues = await page.evaluate(() => {
        const top = document.querySelector('.topbar').getBoundingClientRect().bottom;
        const links = [...document.querySelectorAll('.essay-index a')];
        const bad = [];
        for (const a of links) {
          const h = document.getElementById(a.hash.slice(1));
          if (!h || h.textContent !== a.textContent) {
            bad.push(a.hash);
            continue;
          }
          h.scrollIntoView({block:'start',behavior:'instant'});
          const r = h.getBoundingClientRect();
          if (r.top < top - 1 || r.bottom > innerHeight) bad.push([a.hash,r.top,top]);
        }
        return {bad, count: links.length};
      });
      assert.deepEqual(issues.bad, []);
      checked += issues.count;
      const destination = await page.$eval('.essay-index nav a:last-child', a => a.hash);
      await page.click('.essay-index nav a:last-child');
      await page.waitForFunction(hash => location.hash === hash, {}, destination);
      await page.click('.essay footer a[href="#contents"]');
      await page.waitForFunction(() => location.hash === '#contents');
      await visit('/mission/#writings');
    }
  }
  await page.setJavaScriptEnabled(false);
  await page.setViewport({width: 375, height: 812});
  // Start each visit from another document. A fragment-only navigation
  // preserves the previous contents list's open state.
  for (const route of ['/vision/', '/manifesto/', '/vision/#section-16',
    '/manifesto/#what-the-whales-can-hear', '/vision/#in-whose-world',
    '/vision/#what-the-bird-knew', '/vision/#a-harbour-that-grows', '/vision/#evidence']) {
    await page.goto('about:blank');
    await visit(route);
    await checkLayout('.essay-body');
    if (route.includes('#')) {
      const hash = new URL(route, server.baseUrl).hash;
      const visible = await page.$eval(hash, node => {
        const r = node.getBoundingClientRect();
        return r.top >= document.querySelector('.topbar').getBoundingClientRect().bottom && r.bottom < innerHeight;
      });
      assert.ok(visible, route + ' should land below the header on a fresh visit');
    }
    await page.click('#contents');
    await page.waitForSelector('.essay-index[open] nav a', {visible: true});
  }
  assert.deepEqual(errors, []);
  console.log(checked, 'chapter and part landings passed at five widths, both themes, keyboard navigation and script-free reading.');
} finally {
  await browser.close();
  await server.close();
}
