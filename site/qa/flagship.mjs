// Run after npm run build. Exercise the public essay using only local assets.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { attachCollectors, launchBrowser } from './lib/browser.mjs';
import { startServer } from './lib/server.mjs';

const server = await startServer(fileURLToPath(new URL('../dist/', import.meta.url)));
let browser;
try {
  ({ browser } = await launchBrowser());
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const { state } = attachCollectors(page, server.baseUrl);
  await page.setRequestInterception(true);
  page.on('request', req => /^https?:/.test(req.url()) && !req.url().startsWith(server.baseUrl + '/')
    ? req.abort() : req.continue());
  const media = scheme => page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' },
    { name: 'prefers-color-scheme', value: scheme },
  ]);
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const cuePaper = () => page.$eval('#cue-scene', el =>
    Array.from(el.getContext('2d').getImageData(0, 0, 1, 1).data));
  const palette = () => page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    const lab = !!document.querySelector('#theme-toggle');
    const keys = lab
      ? ['bg','surface','soft','stroke','stroke-strong','ink','ink-muted','ink-subtle','accent','gold']
      : ['bg','surface','surface-well','rule','rule-strong','text','text-soft','text-faint','accent','brass'];
    const button = document.querySelector('.theme-toggle');
    const style = getComputedStyle(button);
    return [...keys.map(k => css.getPropertyValue('--'+k).trim().toLowerCase()),
      button.textContent.trim(), style.backgroundColor, style.borderColor, style.color, style.borderRadius];
  });
  const checkCanvas = async () => {
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const [r,g,b,a] = await cuePaper();
    assert.equal(a,255);
    assert.equal('rgb('+[r,g,b].join(', ')+')',background);
  };
  const text = sel => page.$eval(sel, el => el.textContent.trim());
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    'Horizontal overflow at ' + page.viewport().width + 'px');
  for (const width of [375, 1280]) {
    const initialTheme = width === 375 ? 'dark' : 'light';
    const alternate = initialTheme === 'dark' ? 'light' : 'dark';
    await media('light');
    await page.setViewport({ width, height: 820 });
    await page.goto(server.baseUrl + '/papers/');
    await page.waitForSelector('.theme-toggle');
    assert.equal(await theme(),'dark');
    const portal = { dark: await palette() };
    await page.click('.theme-toggle');
    await page.mouse.move(0,0);
    portal.light = await palette();
    if (initialTheme === 'dark') await page.evaluate(()=>localStorage.removeItem('coh-theme'));
    await page.goto(server.baseUrl + '/labs/the-platonic-manifold/');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForSelector('#model-choice:enabled');
    await page.waitForFunction(() => document.querySelector('#heroPlayBtn').textContent === 'Replay');
    await fit();
    assert.ok(await page.$eval('#heroCanvas', el => el.getBoundingClientRect().bottom <= innerHeight),
      'The two maps should fit the first screen');
    for (const i of [0,1,2]) {
      await page.click('#heroBar [data-step="'+i+'"]');
      assert.equal(await page.$eval('#heroBar [aria-pressed="true"]', el=>+el.dataset.step),i);
    }
    assert.match(await text('#heroStepCap'), /117 of 120/);
    assert.equal(await theme(),initialTheme);
    assert.deepEqual(await palette(),portal[initialTheme]);
    await checkCanvas();
    assert.equal(await page.$eval('#theme-toggle', el=>el.getAttribute('aria-label')), 'Switch to '+alternate+' mode');
    assert.ok(await page.evaluate(()=>{
      const mid = selector => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return rect.top + rect.height / 2;
      };
      return Math.abs(mid('.imprint') - mid('#theme-toggle')) < 2;
    }),'The theme control and site title should fit on one row');
    await page.click('#map-topics [data-topic="0"]');
    await page.click('#map-example');
    assert.match(await text('#picked-text'), /dips in starlight/);
    const beforeSwitch = await cuePaper();
    await page.focus('#theme-toggle');
    await page.keyboard.press('Enter');
    assert.equal(await theme(),alternate);
    assert.deepEqual(await palette(),portal[alternate]);
    await checkCanvas();
    assert.notDeepEqual(await cuePaper(),beforeSwitch,'Paused steering canvas stayed in the old theme');
    assert.match(await text('#picked-text'), /dips in starlight/);
    assert.equal(await text('#heroPlayBtn'),'Replay');
    await page.click('#theme-toggle');
    assert.equal(await theme(),initialTheme);
    assert.deepEqual(await cuePaper(),beforeSwitch);
    await page.click('#clear-sentence');
    await page.click('[data-rank="top10"]');
    assert.match(await text('#rank-note'),/1,965/);
    await page.click('[data-rank="top1"]');
    assert.match(await text('#rank-note'),/1,791/);
    await page.waitForSelector('#growth-data tbody');
    assert.equal(await page.$$eval('#growth-data tbody tr', rows=>rows.length),12);
    await page.click('[data-growth="text"]');
    assert.match(await text('#growth-value'),/1,736 of 2,000/);
    await page.focus('#growth-plot');
    await page.keyboard.press('Home');
    assert.match(await text('#growth-value'),/584 of 2,000/);
    await page.keyboard.press('ArrowRight');
    assert.match(await text('#growth-value'),/1,121 of 2,000/);
    await page.click('[data-growth="width"]');
    assert.match(await text('#growth-value'),/1,791 of 2,000/);
    await page.select('#growth-target','openai_3_large');
    assert.match(await text('#growth-value'),/554 of 600/);
    await page.click('#growth-prev');
    assert.match(await text('#growth-value'),/518 of 600/);
    await page.click('[data-growth="text"]');
    await page.click('#growth-plot svg > g > circle:first-of-type');
    assert.match(await text('#growth-value'),/365 of 600/);
    await page.click('#scaling summary');
    await fit();
    await page.click('#scaling summary');
    const gaps = () => page.$$eval('.word-hand', hands => {
      const angles = hands.map(hand=>hand.transform.baseVal[0].angle);
      return [0,1].map(i=>Math.abs(Math.sin((angles[i]-angles[i+1])*Math.PI/360)));
    });
    const initial = await gaps();
    assert.ok(initial.every(g=>g>.5));
    assert.equal(await text('#word-sound'),'Sound off');
    const seek = (selector,seconds) => page.$eval(selector,(input,seconds)=>{
      input.value = Math.round(seconds * window.WordMotion.hz);
      input.dispatchEvent(new Event('input'));
    },seconds);
    await page.click('#word-lines button:first-child');
    const one = await gaps();
    assert.ok(one[0]<.01 && one[1]>.5);
    await page.click('#word-lines button:last-child');
    assert.ok((await gaps()).every(g=>g<.01));
    await seek('#word-time',2);
    assert.ok(await page.$$eval('.torque',g=>g.some(a=>Number(a.getAttribute('opacity'))>.5)));
    assert.ok(await page.$$eval('.word-wave',waves=>waves.every(w=>{
      const start=w.getPointAtLength(0);
      const point=w.closest('g[transform]').querySelector('.wave-point');
      return Math.abs(start.y-Number(point.getAttribute('cy')))<.01;
    })));
    await page.click('#word-lines button:first-child');
    const other = await gaps();
    assert.ok(other[0]>.5 && other[1]<.01);
    await page.click('#word-reset');
    assert.deepEqual(await gaps(),initial);
    await page.click('#om-play');
    await page.waitForFunction(()=>+document.getElementById('om-time').value>0);
    assert.equal(await text('#om-check-play'),'Pause');
    await seek('#om-time',9.6);
    assert.equal(await text('#om-play'),'Replay');
    const separation = await page.$$eval('.om-dial',dials=>dials.map(dial=>{
      const a=[...dial.querySelectorAll('.om-needle')].map(h=>h.transform.baseVal[0].angle);
      return Math.abs(a[2]-a[0]);
    }));
    assert.ok(separation[0]<.1 && separation[1]>53 && separation[1]<56);
    assert.ok(await page.evaluate(()=>{
      const {simulate} = window.WordMotion;
      return [0,.5].every(p=>{
        const trace = simulate([true,true],p);
        const score = row=>row.alignment * row.spread**p;
        return trace.every((row,i)=>score(row)>0 && (!i || score(row)+1e-12>=score(trace[i-1])));
      });
    }));
    await page.click('#oscillator-math [data-symbol="PR_rank"]');
    assert.match(await text('#om-gloss'),/participation/i);
    await page.click('#infonce ~ details summary');
    const [pairs,moments,full] = await page.$$eval('.om-values dd', values=>values.map(v=>v.textContent));
    assert.equal(pairs,moments);
    assert.notEqual(pairs,full);
    await page.click('#om-check-play');
    await page.waitForFunction(()=>+document.getElementById('om-time').value<1000);
    await page.click('#om-check-play');
    assert.equal(await text('#om-play'),'Play');
    assert.equal(await text('#cue-play'), 'Replay');
    for (const step of [0, 1, 2, 3]) {
      await page.click(`[data-cue-stage="${step}"]`);
      assert.equal(await page.$eval('[data-cue-stage][aria-pressed="true"]', el => +el.dataset.cueStage), step);
    }
    await page.click('#cue-play');
    assert.equal(await text('#cue-play'), 'Pause');
    await page.click('#cue-play');
    assert.equal(await text('#cue-play'), 'Play');

    const { guide, receipt, links } = await page.evaluate(async () => {
      const guide = await (await fetch(document.querySelector('link[rel="describedby"]').href)).json();
      const receipt = await (await fetch(guide.evidence.data)).json();
      return { guide, receipt, links: Array.from(document.links, a => a.pathname + a.hash) };
    });
    for (const route of [guide.links.pdf, guide.links.verification_prompt, guide.evidence.data]) {
      assert.ok(links.includes(route), route);
    }
    const { key } = guide.steering.first_comparison;
    for (const id of [...receipt.meta.recipients, 'all']) {
      await page.select('#model-choice', id);
      const row = id === 'all' ? receipt.pooled[key] : receipt.per_recipient[id].arms[key];
      for (const [kind, rate] of [['target', row.acc ?? row.mean_acc], ['control', row.null_b_acc ?? row.mean_null_b]]) {
        assert.equal(await text('#' + kind + '-rate'), (100 * rate).toFixed(1) + '%', id);
        const widthPct = await page.$eval('#' + kind + '-bar', el => parseFloat(el.style.width));
        assert.ok(Math.abs(widthPct - 100 * rate) < 1e-5, id);
      }
    }

    await page.click('[data-live="redraw"]');
    assert.match(await text('#liveReadout'), /Separate benchmark/);
    await page.$eval('#liveInput', input => input.select());
    await page.keyboard.type('zzzxxyy');
    await page.keyboard.press('Enter');
    assert.match(await text('#liveReadout'), /No shared words/);
    assert.equal(await text('#liveNeighbors'), '');
    await page.click('#sampleLinks button');
    assert.match(await text('#liveReadout'), /shared words/);
    assert.equal(await page.$$eval('#liveNeighbors li', els => els.length), 3);
    await fit();
    await media(alternate);
    await page.reload();
    await page.waitForSelector('#theme-toggle:not([hidden])');
    assert.equal(await theme(),initialTheme,'Saved theme should override device settings after reload');
    await page.goto(server.baseUrl + '/');
    assert.equal(await theme(),initialTheme,'Portal should pick up the choice made in the essay');
    await page.evaluate(()=>localStorage.removeItem('coh-theme'));
    await page.goto(server.baseUrl + guide.links.verification_prompt);
    await page.waitForFunction(() => document.querySelector('#agent-prompt-output')?.value.includes('Table 5'));
    assert.equal(await page.$eval('#agent-paper-select', el => el.value), 'the-platonic-manifold');
    const prompt = () => page.$eval('#agent-prompt-output', el => el.value);
    assert.ok((await prompt()).includes(guide.geometry.data));
    assert.doesNotMatch(await prompt(), /git clone/);
    await page.click('#agent-include-local');
    assert.match(await prompt(), /git clone/);
    await page.click('#verify-flagship-button');
    assert.doesNotMatch(await prompt(), /git clone/);
    for (const errors of Object.values(state)) assert.deepEqual(errors, []);
    console.log('Essay, agent handoff, paired controls and sentence exercise passed at ' + width + 'px');
  }
} finally {
  await browser?.close();
  await server.close();
}
