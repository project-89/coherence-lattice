// Run from site/ after npm run build. Exercise the release and the
// programme as a reader, without fetching any outside material.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './lib/browser.mjs';
import { startServer } from './lib/server.mjs';

const dist = new URL('../dist/', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL('.' + path, dist)));
const { endpoints } = json('/.well-known/agent.json');
const guide = json(endpoints.platonic_manifold_research_json);
const { papers } = json(guide.links.catalogue);
const server = await startServer(fileURLToPath(dist));
const errors = [];
let browser;
try {
  ({ browser } = await launchBrowser());
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(server.baseUrl + '/')) {
      errors.push('External request ' + request.url());
      return request.abort();
    }
    return request.continue();
  });
  const reduce = value => page.emulateMediaFeatures([{ name:'prefers-reduced-motion', value }]);
  const click = sel => page.click(sel);
  const text = sel => page.$eval(sel, el => el.textContent.trim());
  const count = sel => page.$$eval(sel, els => els.length);
  const show = sel => page.waitForSelector(sel, {visible:true});
  const setSize = (width, height = 840) => page.setViewport({width,height});
  const layout = async () => {
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => {
      const targets = document.querySelectorAll('.research-suite, .study-orbits a, .research-suite input, .research-suite svg, #archive-tools, .paper-showcase-card, .paper-hero-header');
      return [...targets].filter(node => {
        const box = node.getBoundingClientRect();
        return box.width && (box.left < -1 || box.right > innerWidth + 1);
      }).map(el => el.outerHTML.slice(0,100)).concat(document.documentElement.scrollWidth > innerWidth + 1 ? ['document'] : []);
    });
    assert.deepEqual(overflow, [], page.url() + ' at ' + page.viewport().width + 'px ' + overflow.join(', '));
    assert.deepEqual(errors, []);
  };
  const visit = async path => {
    await page.goto(server.baseUrl + path, { waitUntil:'load' });
    await layout();
  };
  const follow = async (sel, path) => {
    await Promise.all([page.waitForNavigation({waitUntil:'load'}), click(sel)]);
    assert.equal(page.url(), server.baseUrl + path);
    await layout();
  };
  const jump = async (sel, id) => {
    await click(sel);
    await page.waitForFunction(id => location.hash === '#' + id, {}, id);
    const y = await page.$eval('#' + id, el => el.getBoundingClientRect().top);
    assert.ok(y >= 51 && y < 180, 'Destination ' + id + ' at ' + y);
  };
  const visibleCards = '#papers-grid a:not([hidden])';
  await reduce('reduce');
  for (const width of [1440, 375]) {
    await setSize(width);
    await visit('/papers/');
    await show('[data-sky-play]');
    assert.equal(await text('[data-sky-play]'), 'Replay');
    assert.equal(await text('#archive-tools [data-illustrations]'), 'Play illustrations');
    for (const [key, topic] of [[1,'cell biology'],[7,'compilers'],[0,'astronomy']]) {
      await click('[data-topic="' + key + '"]');
      assert.equal(await count('[data-topic][aria-pressed="true"]'),1);
      assert.ok((await text('[data-sky-caption]')).includes(topic));
    }
    await click('[data-sky-play]');
    assert.equal(await text('[data-sky-play]'), 'Pause');
    await click('[data-sky-play]');
    assert.equal(await text('[data-sky-play]'), 'Play');
    await click('.theme-toggle');
    await layout();
    await jump('.publication a[href="#archive"]','archive');
    await click('#archive-tools [data-illustrations]');
    assert.equal(await text('#archive-tools [data-illustrations]'), 'Pause illustrations');
    await click('#archive-tools [data-illustrations]');
    for (const chip of await page.$$('#papers-filters [data-category]')) {
      const group = await chip.evaluate(el => el.dataset.category);
      await chip.click();
      const entries = await page.$$eval(visibleCards, cards => cards.map(c => c.dataset.category));
      assert.ok(entries.length && entries.every(tag => group === 'all' || group === tag));
    }
    await click('#papers-filters [data-category="all"]');
    await page.type('#papers-search','oscillators   manifold');
    const filtered = await page.$$eval(visibleCards, els => els.map(e => e.pathname));
    assert.ok(filtered.includes(guide.links.paper) && filtered.length < papers.length);
    await page.type('#papers-search', ' impossible-match-xyz');
    assert.equal(await count(visibleCards),0);
    await click('#archive-reset');
    assert.equal(await count(visibleCards),papers.length);
    assert.ok(await page.$eval('#papers-search', el => document.activeElement === el));
    await follow('.programme-band',guide.url);
    await jump('.research-trail a[href="#library"]','library');
    assert.equal(await count('#library li a'),guide.library.length);
    for (const study of guide.investigations) {
      const root = '#' + study.id;
      await jump('.study-orbits a[href="' + root + '"]', study.id);
      if (study.views) {
        await page.focus(root + ' input:checked');
        for (let i=0; i<study.views.length; i++) {
          assert.equal(await count(root + ' [data-view]:not([hidden])'),1);
          assert.equal(await text(root + ' [data-view]:not([hidden]) strong'),study.views[i].value);
          await page.keyboard.press('ArrowRight');
        }
      }
      for (const sel of [root + ' .investigation-notes details:first-child',root + ' .related-result',root + ' [data-research-brief]']) {
        await click(sel + ' summary');
        assert.ok(await page.$eval(sel, el => el.open));
      }
      const brief = await page.$eval(root + ' textarea', el => el.value);
      assert.ok(brief.includes(server.baseUrl + endpoints.platonic_manifold_research_json));
      assert.ok(brief.includes(server.baseUrl + study.url));
      await layout();
      await jump(root + ' .return-questions','questions');
    }
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {value: { writeText: async text => { window.copied = text; } }});
    });
    await click('#reading [data-research-brief] button');
    assert.ok(await page.evaluate(() => window.copied.endsWith('#reading')));
    await page.evaluate(() => { navigator.clipboard.writeText = async () => {throw Error('local fallback')}; });
    await click('#reading [data-research-brief] button');
    await show('#reading [role="status"]');
    assert.match(await text('#reading [role="status"]'), /Select Copy/);
    for (const key of ['A','B','C']) await click('[data-ask="'+key+'"]');
    assert.match(await text('[data-square-game] output'), /All four squares are absent/);
    await click('[data-restart]');
    assert.equal(await count('[data-key]:not(.ruled-out)'),13);
    await click('[data-next-table]');
    for (const key of ['D','C','B']) await click('[data-ask="'+key+'"]');
    assert.equal(await count('[data-key]:not(.ruled-out)'),1);
    assert.match(await text('[data-square-game] output'), /² =/);
    await visit('/papers/');
    await follow('.feature-links a[href$="#reproduce"]',guide.links.paper + '#reproduce');
    await show('#reproduce[open] #repro-code');
    await follow('.paper-hero-header a[href$="/research/platonic-manifold/"]',guide.url);
    await follow('.programme-lead a.btn',guide.links.essay);
    await follow('#programme a[href$="/research/platonic-manifold/"]',guide.url);
    await follow('.research-invitation .primary',guide.links.contribute);
    const landing = await page.$eval('#platonic-manifolds h3', heading => ({
      y:heading.getBoundingClientRect().top,
      bar:document.querySelector('.topbar').getBoundingClientRect().bottom,
    }));
    assert.ok(landing.y >= landing.bar && landing.y < 180, 'Contribution heading hidden or off screen');
    await follow('#platonic-manifolds a[href$="/research/platonic-manifold/"]',guide.url);
    console.log('Pass · interactive routes and controls at ' + width + 'px');
  }
  for (const width of [320, 390, 768, 940, 1024, 1280]) {
    await setSize(width);
    await visit(guide.url);
    await page.evaluate(() => { for (const el of document.querySelectorAll('.investigation details')) el.open = true; });
    await layout();
    await visit('/papers/');
    await show('[data-sky-play]');
    await layout();
  }
  console.log('Pass · intermediate widths with every research note open');
  await reduce('no-preference');
  await visit('/papers/');
  await show('[data-sky-play]');
  assert.equal(await text('[data-sky-play]'),'Pause');
  await reduce('reduce');
  await page.waitForFunction(() => document.querySelector('[data-sky-play]').textContent === 'Replay');
  assert.equal(await text('[data-illustrations]'), 'Play illustrations');
  await page.setJavaScriptEnabled(false);
  await setSize(360);
  await visit(guide.url);
  assert.equal(await count('[data-view]:not([hidden])'),guide.investigations.reduce((n,s) => n + (s.views?.length ?? 0), 0));
  await show('[data-static-table]');
  await visit('/papers/');
  await show('[data-sky-poster]');
  assert.equal(await count(visibleCards),papers.length);
  assert.deepEqual(errors, []);
  console.log('Pass · live motion preference, script-free snapshots and archive');
} finally {
  await browser?.close();
  await server.close();
}
