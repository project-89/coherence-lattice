// Built-site regression for a learner, a teacher and a source-reading agent.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './lib/browser.mjs';
import { startServer } from './lib/server.mjs';

const server = await startServer(fileURLToPath(new URL('../dist/', import.meta.url)));
let browser;
try {
  ({ browser } = await launchBrowser());
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => {
    if (req.url().startsWith('http') && !req.url().startsWith(server.baseUrl + '/')) errors.push(req.url());
  });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument(() => {
    // Exercise both clipboard paths without touching a real clipboard.
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => {
      if (window.blocked) throw Error('Denied');
      window.written = text;
    } } });
  });
  const fit = async () => {
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1), page.url());
  };
  const visit = async path => { await page.goto(server.baseUrl + path, { waitUntil: 'load' }); await fit(); };
  const follow = async selector => {
    await Promise.all([page.waitForNavigation({waitUntil:'load'}), page.click(selector)]);
    await fit();
  };
  const text = selector => page.$eval(selector, el => el.textContent);
  const value = selector => page.$eval(selector, el => el.value);
  for (const width of [375, 1280]) {
    await page.setViewport({ width, height:820 });
    await visit('/study/');
    await page.waitForFunction(() => document.querySelector('#study-motion').textContent === 'Play');
    const getArt = () => page.$eval('#study-art', canvas => canvas.toDataURL());
    const initial = await getArt();
    await page.click('[data-interest="sound"]');
    assert.notEqual(await getArt(), initial);
    await page.click('[data-level="familiar"]');
    await page.click('[data-length="course"]');
    assert.ok(await page.$$eval('#steps li', els => els.length > 4));
    await fit();
    await page.click('[data-level="new"]');
    await page.click('[data-length="short"]');
    const url = '/curriculum/sections/00-phase-and-sound.html';
    assert.equal(await page.$eval('#study-start', a => a.pathname), url);
    assert.match(await text('#preview-try'), /Detune/);
    assert.equal(await page.$eval('#preview-link', a => a.pathname), url);
    const secret = 'A private question about cellos';
    await page.type('#study-note', secret);
    const brief = await value('#study-prompt');
    assert.ok(brief.includes(secret) && brief.includes('/data/lesson-curriculum-sections-00-phase-and-sound.json'));
    await page.click('#copy-study');
    assert.equal(await page.evaluate(() => window.written), brief);
    await page.evaluate(() => {
      const make = URL.createObjectURL;
      URL.createObjectURL = blob => { window.download = blob; return make(blob); };
      document.addEventListener('click', e => { if (e.target.download) e.preventDefault(); }, true);
    });
    await page.click('#download-study');
    assert.equal(await page.evaluate(() => window.download.text()), brief + '\n');
    await page.click('#study-share');
    assert.equal(await page.evaluate(() => window.written), server.baseUrl + '/study/?interest=sound&level=new&length=short');
    await page.click('#study-save');
    assert.ok(!await page.evaluate(s => (location.href + JSON.stringify(localStorage)).includes(s), secret));
    await follow('#study-start');
    assert.equal(new URL(page.url()).pathname, url);
    assert.match(await text('.study-return'), /Step 1 of 4/);
    await page.click('.study-door a.story-link');
    assert.equal(new URL(page.url()).hash, '#fig-beats');
    await page.click('.study-reflection details summary');
    await page.click('.study-reflection details details summary');
    assert.ok((await text('.study-reflection details details p')).length);
    await page.evaluate(() => { window.blocked = true; });
    await page.click('[data-lesson-copy]');
    assert.ok((await value('.study-reflection textarea')).includes(url));
    await page.click('.study-progress button');
    await follow('.study-progress a');
    assert.match(await text('.study-return'), /Step 2 of 4/);
    await follow('.study-return a');
    assert.match(await text('#study-count'), /1 of 4/);
    assert.equal(await value('#study-note'), '');
    assert.match(await value('#study-prompt'), /- \[x\]/);
    await visit('/study/?interest=proof&level=research&length=one');
    await page.click('#study-restore');
    assert.match(await text('#study-count'), /1 of 4/);
    await page.click('#steps li button');
    assert.match(await text('#study-start'), /Start learning/);
    await page.click('#study-clear'); await page.click('#study-clear');
    assert.equal(await page.evaluate(() => localStorage.getItem('coherence-study-v1')), null);

    const name = 'Foundation.Rung0.SpineGauge.gauge_invariance';
    await visit('/lean/explorer.html?node=' + name);
    const source = '.lean-source-reader';
    await page.waitForSelector(source, { visible:true });
    await page.click(source + ' summary');
    await page.waitForFunction(() => {
      const status = document.querySelector('[data-source-status]').textContent;
      return !status.includes('Opening');
    });
    const href = await page.$eval('[data-module-text]', a => a.href);
    if (href.startsWith(server.baseUrl + '/lean/source/')) {
      assert.match(await text(source + ' pre'), /gauge_invariance/);
      await page.click(source + ' [data-more-lines]');
    } else assert.match(href, /^https:\/\/raw\.githubusercontent\.com\/project-89\/Foundation\/[a-f0-9]{40}\//);
    await page.click(source + ' [data-copy-brief]');
    assert.ok(await page.evaluate(n => window.written.includes(n), name));
    await fit();
    console.log('Study, progress, handoff and proof reading passed at ' + width + 'px');
  }
  await page.setJavaScriptEnabled(false);
  await visit('/study/');
  assert.ok(await page.$$eval('.study-shelf li a', links => links.length > 60));
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
