// Short browser regression for the public learning path, using the built site.
// Run from the mother repository with node site/qa/journey.mjs after make site-build.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './lib/browser.mjs';
import { startServer } from './lib/server.mjs';

const server = await startServer(fileURLToPath(new URL('../dist/', import.meta.url)));
let browser;
try {
  ({ browser } = await launchBrowser());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const visit = async path => {
    await page.goto(server.baseUrl + path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => document.body.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, path + ' extends outside the viewport');
  };
  const change = (selector, value) => page.$eval(selector, (input, v) => {
    input.value = v;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
  const text = selector => page.$eval(selector, el => el.textContent);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  for (const width of [375, 1280]) {
    await page.setViewport({ width, height: 830 });
    await visit('/');
    assert.equal(await page.$eval('#sky-toggle', el => el.ariaLabel), 'Play motion');
    await page.click('#sky-pulse');
    const events = await page.$eval('#pulse-observation', el => el.dataset.events);
    assert.equal(JSON.parse(events).length, 1);
    assert.match(await text('#sky-note'), /^5 lights/);
    await page.click('#sky-note');
    await page.click('#pulse-brief');
    assert.ok(await page.$eval('#home-agent-prompt-text', (el, e) => el.value.includes(e), events));

    await visit('/research/');
    await page.click('#ripple-kick');
    const observed = () => text('#ripple-observation');
    const start = await observed();
    await change('#ripple-scrub', 121);
    const later = await observed();
    assert.ok(parseInt(later) > parseInt(start));
    await change('#ripple-scrub', 0);
    assert.equal(await observed(), start);
    await change('#ripple-scrub', 121);
    assert.equal(await observed(), later);

    await visit('/learn/');
    const lessons = await page.$$eval('.trail-stop', links => links.map(a => a.pathname));
    assert.equal(lessons.length, 5);
    const original = await text('#meadow-description');
    await page.click('#meadow-join');
    assert.notEqual(await text('#meadow-description'), original);
    for (const lesson of lessons) {
      await visit(lesson);
      const answer = await page.$eval('.recall-check', el => el.dataset.answer);
      await page.click('.recall-option[data-choice="' + answer + '"]');
      assert.ok((await text('.recall-feedback')).trim());
    }
    await page.click('#rings > summary');
    await page.click('#mind-frozen');
    await page.click('#mind-sleep');
    assert.equal(await page.$eval('#mind-frozen', b => b.ariaPressed), 'true');
    await page.click('#mind-reset');
    assert.equal(await text('#mind-play'), 'Play');

    await visit('/curriculum/');
    const fifth = await text('#chord-reading');
    await page.click('[data-interval="1,2"]');
    assert.notEqual(await text('#chord-reading'), fifth);
    await visit('/lean/');
    await change('#compass-angle', 25);
    assert.equal(await text('#compass-value'), '90°');
    await page.click('#compass-open');
    assert.equal(await text('#compass-value'), '75°');
    await page.click('#compass-loop');
    assert.equal(await text('#compass-value'), '90°');
    await page.click('[data-line="2"]');
    assert.match(await text('#compass-lean'), /holonomy_gaugeTwist, hclosed/);
    await visit('/curriculum/sections/formal-proof-lean.html');
    await page.waitForSelector('#lean-node-buttons button');
    await page.click('#lean-taint-btn');
    assert.equal(await page.$eval('#lean-taint-btn', b => b.ariaPressed), 'true');
    assert.deepEqual(errors, []);
    console.log('Learning path passed at ' + width + 'px');
  }
} finally {
  await browser?.close();
  await server.close();
}
