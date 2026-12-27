// Deep links whose targets only exist after the page fetches and renders data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {launchBrowser} from './lib/browser.mjs';
import {startServer} from './lib/server.mjs';

const root = new URL('../dist/',import.meta.url);
const data = file => JSON.parse(readFileSync(new URL('data/'+file+'.json',root),'utf8'));
const {program_map, open_problems} = data('ecosystem_sync');
const {lean_modules} = data('search_index');
const {terms} = data('glossary');
const server = await startServer(fileURLToPath(root));
let browser;
try {
  ({browser} = await launchBrowser());
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion', value:'reduce'}]);
  for (const [route,key,items] of [['contribute','op',open_problems],['ecosystem','pm',program_map]]) {
    await page.goto(server.baseUrl+'/'+route+'/#'+items.at(-1).id);
    for (const {id} of [...items].reverse()) {
      await page.waitForFunction(id => {
        const el = document.getElementById(id);
        if (!el || !el.contains(document.activeElement)) return false;
        const details = el.matches('details') ? el : el.querySelector('details');
        const box = el.getBoundingClientRect();
        return (!details || details.open) && box.bottom > 0 && box.top < innerHeight;
      },{},id);
      if (id === items[0].id) break;
      await page.$eval('#'+key+'-search',el=>{
        el.value = 'no-matching-result-999';
        el.dispatchEvent(new Event('input'));
      });
      const next = items[items.findIndex(item=>item.id===id)-1].id;
      assert.equal(await page.$('#'+next),null);
      await page.evaluate(next=>location.hash=next,next);
    }
    console.log(items.length,route,'links opened the requested entry despite filters');
  }
  const glossaryTerm = terms.find(term => term.formal_tex) ?? terms[0];
  await page.goto(server.baseUrl+'/glossary.html#'+encodeURIComponent(glossaryTerm.key));
  await page.waitForFunction((id,total) => {
    const el = document.getElementById(id);
    if (!el) return false;
    const details = el.querySelector('details[data-glossary-eq]');
    const box = el.getBoundingClientRect();
    return (!details || details.open) && box.bottom > 0 && box.top < innerHeight &&
      document.getElementById('glossary-count')?.textContent === `${total} / ${total} terms`;
  },{},glossaryTerm.key,terms.length);
  const missingTerms = await page.evaluate(ids => ids.filter(id => !document.getElementById(id)),
    terms.map(term => term.key));
  assert.deepEqual(missingTerms,[]);
  await page.evaluate(() => { location.hash = '%'; });
  await page.waitForFunction(total => document.getElementById('glossary-count')?.textContent === `${total} / ${total} terms`,
    {},terms.length);
  await page.goto(server.baseUrl+'/glossary.html#%');
  await page.waitForFunction(total => document.getElementById('glossary-count')?.textContent === `${total} / ${total} terms`,
    {},terms.length);
  assert.equal(await page.$eval('#glossary-list', el => el.innerText.includes('Could not load')),false);
  await page.evaluate(id => { location.hash = id; },glossaryTerm.key);
  await page.waitForFunction(id => {
    const el = document.getElementById(id);
    if (!el) return false;
    const box = el.getBoundingClientRect();
    return box.bottom > 0 && box.top < innerHeight;
  },{},glossaryTerm.key);
  console.log(terms.length,'glossary terms rendered; deep links and malformed fragments stayed safe');
  for (const item of [lean_modules.find(i=>!i.n),lean_modules.find(i=>i.n),lean_modules.at(-1)].filter(Boolean)) {
    await page.goto(server.baseUrl+item.u);
    await page.waitForFunction(id=>document.querySelector('#dag-inspector code')?.textContent===id,{},item.id);
  }
  await page.goto(server.baseUrl+'/labs/the-platonic-manifold/');
  const proof = await page.$eval('#oscillator-math a[href*="explorer.html?node="]',a=>a.href);
  await page.goto(proof);
  const name = new URL(proof).searchParams.get('node');
  await page.waitForFunction(name=>document.querySelector('#registry-inspector')?.innerText.includes(name),{},name);
  console.log('Lean module samples and the essay’s theorem opened directly');
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  await server.close();
}
