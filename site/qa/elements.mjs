// Run against the complete built guide, including its real assets and data.
import path from 'node:path';
import {launchBrowser} from './lib/browser.mjs';
import {startServer} from './lib/server.mjs';
import assert from 'node:assert/strict';
const server=await startServer(path.resolve('dist'));
const {browser}=await launchBrowser();
try {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const click=selector=>page.click(selector);
  const text=selector=>page.$eval(selector,e=>e.textContent);
  const active=()=>text('#el-name');
  for(const [width,height] of [[1366,768],[1024,720],[390,844],[320,640]]) {
    await page.setViewport({width,height});
    await page.goto(server.baseUrl+'/physics/elements/',{waitUntil:'load'});
    await page.waitForSelector('#el-grid button',{timeout:4000});
    await page.evaluate(()=>document.fonts.ready);
    assert.equal((await page.$$('#el-grid button')).length,118);
    assert.equal(await active(),'Argon');
    const metrics=await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-innerWidth,
      bottom:document.querySelector('[data-z="103"]').getBoundingClientRect().bottom,
      layout:document.querySelector('#el-grid').getBoundingClientRect().width
    }));
    assert.ok(metrics.overflow<=1,JSON.stringify(metrics));
    if(width>=1024) assert.ok(metrics.bottom<height,JSON.stringify(metrics));
    await page.focus('[data-z="18"]');await page.keyboard.press('ArrowDown');
    assert.equal(await active(),'Krypton');
    await page.type('#el-query','gold');await page.keyboard.press('Enter');
    assert.equal(await active(),'Gold');
    await click('#el-pin');assert.equal(await active(),'Mercury');
    assert.equal(await page.$eval('#el-b',e=>e.value),'79');
    await page.select('#el-filter','absent');await page.select('#el-metric','error');
    assert.equal(await page.$$eval('.el-tile[data-gap]',e=>e.length),10);
    await click('[data-view="cards"][type=button]');
    await click('[data-z="117"]');
    assert.match(await text('#el-delta'),/unknown/);
    await click('#el-tab-density');assert.match(await text('#el-loading'),/No density/);
    await page.select('#el-atom','3');
    await page.waitForSelector('#el-replay:not([hidden])',{timeout:3000});
    await click('#el-final');assert.match(await text('#el-step'),/3.000 electrons/);
    await click('#el-play');await click('#el-play');
    await click('#el-tab-challenge');await click('#el-options button');await click('#el-investigate');
    assert.equal(await active(),'Helium');
    await click('[type=button][data-view="zoom"]');
    await click('[type=button][data-paint="area"]');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log(width+' × '+height,JSON.stringify(metrics),'passed');
  }
} finally {await browser.close();await server.close();}
