// Run from site/ after the ordinary static build.
import assert from 'node:assert/strict';
import path from 'node:path';
import { startServer } from './lib/server.mjs';
import { launchBrowser } from './lib/browser.mjs';

const server=await startServer(path.resolve('dist'));
const { browser }=await launchBrowser();
try{
  for(const width of [320,375,1280]){
    const page=await browser.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url());});
    await page.setViewport({width,height:850});
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    if(width>900)await page.evaluateOnNewDocument(()=>localStorage.setItem('coh-theme','light'));
    const go=async url=>{
      await page.goto(server.baseUrl+url);
      await page.evaluate(()=>document.fonts.ready);
    };
    const click=selector=>page.$eval(selector,el=>el.click());
    const value=selector=>page.$eval(selector,el=>el.textContent);
    const fit=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    await go('/curriculum/map/#clifford');
    assert.equal(await page.$eval('#clifford',el=>el.open),true);
    assert.equal(await value('#ring-play'),'Play');
    await click('#clifford a[href="#lie"]');
    await page.waitForSelector('details#lie[open]');
    assert.equal(await page.evaluate(()=>{
      for(const part of document.querySelectorAll('.future-course')){
        part.open=true;
        if(part.scrollWidth>part.clientWidth+1) return part.id;
        part.open=false;
      }
      return 'fit';
    }),'fit');
    assert.ok(await fit());
    const frame=()=>page.$eval('#ring',el=>el.toDataURL());
    const original=await frame();
    await click('#ring-nudge');
    assert.notEqual(await frame(),original);
    for(const mode of ['bonds','mean','hand']){
      await click('[data-view="'+mode+'"]');
      assert.equal(await page.$eval('[data-view][aria-pressed=true]',el=>el.dataset.view),mode);
    }
    await click('#ring-reset');
    assert.equal(await frame(),original);
    await go('/curriculum/workshop/');
    assert.ok(await fit());
    assert.equal(await value('#pair-play'),'Play');
    assert.equal(await value('#gap-reading'),'90.0°');
    await click('#pair-step');
    assert.ok(parseFloat(await value('#gap-reading'))<90);
    await click('#pair-reset');
    if(process.env.WORKSHOP_SHOTS)await page.screenshot({path:path.join(process.env.WORKSHOP_SHOTS,'lesson'+width+'.png')});
    for(const id of ['measure','difference','collect','replace','predict']){
      assert.equal(await page.$eval('.move:not([hidden])',el=>el.id),id);
      const bad=await page.$eval('#'+id,el=>{
        const faults=[];
        if(!el.querySelectorAll('.eq-symbol').length)faults.push('no symbols');
        for(const symbol of el.querySelectorAll('.eq-symbol')){
          symbol.dispatchEvent(new MouseEvent('click',{bubbles:true}));
          for(const field of ['.pronounce','.description','.eq-live-val']){
            if(!el.querySelector('.eq-detail.visible '+field)?.textContent)faults.push(symbol.dataset.symbol+field);
          }
          symbol.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
        }
        if(el.querySelector('.katex-error'))faults.push('bad equation');
        const math=el.querySelector('.katex-display');
        if(math.scrollWidth>math.clientWidth+1)faults.push('equation too wide');
        const hits=[...math.querySelectorAll('.eq-symbol')].map(n=>n.getBoundingClientRect());
        for(const [i,box] of hits.entries())for(const other of hits.slice(i+1)){
          if(Math.min(box.right,other.right)-Math.max(box.left,other.left)>1&&
             Math.min(box.bottom,other.bottom)-Math.max(box.top,other.top)>1)faults.push('overlapping symbols');
        }
        return faults;
      });
      assert.deepEqual(bad,[],id+': '+bad.join(', '));
      if(id==='difference'){
        await click('#sign-pace');
        await click('#sign-check');
        assert.ok(!(await value('#feedback')).includes('✓'));
        await page.$eval('#bond',el=>{el.value=0;el.dispatchEvent(new Event('input'));});
        await click('#sign-check');
        assert.match(await value('#feedback'),/happen to match here. Raise the starting bond/);
        await click('#pair-reset');
        await click('#sign-pull');
        await click('#sign-check');
        assert.equal(await value('#original-rate'),await value('#edited-rate'));
        if(process.env.WORKSHOP_SHOTS)await page.screenshot({path:path.join(process.env.WORKSHOP_SHOTS,'signs'+width+'.png')});
      }else if(id==='predict'){
        await click('[data-guess="-1"]');
      }else{
        await click('#'+id+' button:not([data-correct])');
        assert.ok((await value('#feedback')).includes('Try again'));
        await click('#'+id+' [data-correct]');
      }
      assert.match(await value('#feedback'),/✓/);
      assert.ok(await fit());
      if(id!=='predict')await click('#walk-next');
    }
    await click('#walk-back');
    assert.equal(await page.$eval('.move:not([hidden])',el=>el.id),'replace');
    await click('#balance');
    await click('[data-guess="0"]');
    assert.match(await value('#feedback'),/✓/);
    for(let i=0;i<10;i++)await click('#pair-step');
    assert.equal(await value('#gap-reading'),'30.0°');
    await click('#live-bond');
    for(let i=0;i<10;i++)await click('#pair-step');
    assert.ok(parseFloat(await value('#k-reading'))>.8);
    assert.ok(parseFloat(await value('#gap-reading'))<30);
    await click('#pair-reset');
    await page.click('#pair-play');
    await page.waitForFunction(()=>parseFloat(document.getElementById('gap-reading').value)<89,{timeout:4000});
    await click('#pair-play');
    await click('#walk-next');
    assert.equal(await page.$eval('.move:not([hidden])',el=>el.id),'measure');
    assert.deepEqual(errors,[]);
    console.log('Course map, sign editor, all equation moves and control comparison passed at '+width+'px');
    await page.close();
  }
}finally{
  await browser.close();
  await server.close();
}
