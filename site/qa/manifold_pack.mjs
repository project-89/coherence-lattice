// Exercise all first-hop pages using a file:// browser with the network disabled.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {launchBrowser} from './lib/browser.mjs';

const dir = process.argv[2] || fileURLToPath(new URL('artifacts/The-Platonic-Manifold/',import.meta.url));
const index = pathToFileURL(path.resolve(dir,'index.html')).href;
async function verifySound(page) {
  // Capture the actual audio buffers from a user-initiated play on each panel.
  await page.evaluate(()=>{
    window.sounds = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      window.sounds.push(this.buffer);
      return start.apply(this,args);
    };
  });
  await page.click('#word-lines button:first-child');
  await page.click('#word-lines button:last-child');
  assert.equal(await page.evaluate(()=>window.sounds.length),0);
  const controls = ['#word-sound','.word-lab [data-listen="pitch"]',
    '.om-dial:first-child .om-sound','.om-dial:last-child .om-sound','.om-lab [data-listen="phase"]'];
  for (const [i,selector] of controls.entries()) {
    await page.click(selector);
    await page.waitForFunction(i=>window.sounds.length===i+1,{},i);
  }
  await page.click('.om-dial:last-child .om-sound');
  const checks = await page.evaluate(()=>window.sounds.map((buffer,i)=>{
    const left=buffer.getChannelData(0),right=buffer.getChannelData(1),rate=buffer.sampleRate;
    const run = WordMotion.simulate([true,true],i === 4 ? .5 : 0);
    let error=0;
    if (i===0 || i===4) {
      for (let j=0;j<left.length;j+=103) {
        const t=WordMotion.hz*j/rate, k=Math.floor(t), f=t-k;
        const expected=run[k].offsets.reduce((sum,angle,n)=>sum+.08*Math.sin(
          2*Math.PI*220*j/rate+angle*(1-f)+run[k+1].offsets[n]*f),0);
        error=Math.max(error,Math.abs(expected-left[j]-right[j]));
      }
    }
    // After settling, the pitch aid should resolve to unison or a three-note chord.
    const amplitudes = [220,275,330].map(freq=>{
      let x=0,y=0;
      for (let j=8*rate;j<9*rate;j++) {
        x+=(left[j]+right[j])*Math.cos(2*Math.PI*j*freq/rate);
        y+=(left[j]+right[j])*Math.sin(2*Math.PI*j*freq/rate);
      }
      return 2*Math.hypot(x,y)/rate;
    });
    return {error,amplitudes};
  }));
  assert.ok(checks.every(row=>row.error<1e-6));
  assert.ok(checks[0].amplitudes[0]>.23 && checks[2].amplitudes[1]>.23);
  assert.ok(checks[3].amplitudes.every(a=>a>.05));
  console.log('Sine phase, unison and chord checks passed');
}
const {browser} = await launchBrowser();
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror',e=>errors.push([page.url(),e.message]));
  page.on('console',msg=>{if(msg.type()==='error') errors.push([page.url(),msg.text().slice(0,200)])});
  page.setDefaultTimeout(7000);
  await page.setOfflineMode(true);
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.goto(index);
  await page.waitForSelector('.word-hand');
  await verifySound(page);
  const hrefs = await page.$$eval('a[href]', links=>[...new Set(links.map(a=>a.href))]);
  for (const link of hrefs) {
    const url = new URL(link);
    if (url.protocol==='https:') {
      assert.equal(url.host,'hazyresearch.stanford.edu');
      continue;
    }
    assert.ok(fs.statSync(fileURLToPath(url)).isFile(),link);
    if (!url.pathname.endsWith('.html')) continue;
    await page.goto(link);
    if (url.hash) await page.waitForSelector(url.hash);
    if (url.pathname.endsWith('/research/platonic-manifold/index.html') && !url.hash) {
      await page.waitForSelector('[data-play-table]:not([hidden])');
      const brief = await page.$eval('#clocks textarea', el => el.value);
      assert.ok(brief.includes('reader/data/platonic-manifold-research.json') && !brief.includes('file:'));
      const localPages = await page.$$eval('#library li a, .programme-note a', links=>links.map(a=>a.href));
      assert.ok(localPages.length > 1);
      for (const dest of localPages) assert.ok(fs.statSync(fileURLToPath(dest)).isFile(),dest);
      await page.click('#clocks fieldset label:last-of-type');
      assert.match(await page.$eval('#clocks [data-view]:not([hidden]) strong',e=>e.textContent),/both histories/);
    }
    if (url.hash==='#verify-flagship') {
      await page.waitForFunction(()=>document.querySelector('#agent-prompt-output').value.includes('Table 5'));
      const feeds = await page.$$eval('a[href]',links=>links.map(a=>a.href).filter(href=>/\/(llms.txt|\.well-known\/agent.json)$/.test(href)));
      assert.ok(new Set(feeds).size>=2);
      for (const feed of feeds) assert.ok(fs.statSync(fileURLToPath(feed)).isFile());
    }
    if (url.pathname.endsWith('/study/index.html')) await page.waitForSelector('[data-interest="language"][aria-pressed="true"]');
    if (['#fig-lock','#fig-ladder'].includes(url.hash)) {
      const id = url.hash.slice(5);
      await page.$eval('#'+id+'-k-slider',el=>{
        el.value = '1.20';
        el.dispatchEvent(new Event('input'));
      });
      await page.waitForFunction(id=>document.getElementById(id+'-k-val').textContent==='1.20',{},id);
    }
    if (url.searchParams.has('node')) {
      await page.waitForSelector('#registry-inspector .lean-source-reader');
      await page.$eval('#registry-inspector .lean-source-reader',el=>el.open=true);
      await page.waitForFunction(()=>document.querySelector('#registry-inspector [data-module-text]').href.startsWith('file:'));
    }
    console.log('Opened',link.split('/').slice(-2).join('/'));
  }
  assert.equal(errors.length,0,JSON.stringify(errors.slice(0,3)));
  console.log(hrefs.filter(href=>href.startsWith('file:')).length,'local essay destinations checked, network disabled');
} finally {
  if (errors.length) console.log(errors.slice(0,5));
  await browser.close();
}
