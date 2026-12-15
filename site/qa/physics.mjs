import assert from 'node:assert/strict';
import path from 'node:path';
import {startServer} from './lib/server.mjs';
import {launchBrowser} from './lib/browser.mjs';

const server=await startServer(path.resolve('dist'));
const {browser}=await launchBrowser();
const desktop=process.argv.includes('--desktop');
const errors=[];
let steps=0,terms=0;
try {
  const p=await browser.newPage();
  await p.setViewport(desktop?{width:1366,height:900}:{width:360,height:810});
  if(desktop) await p.evaluateOnNewDocument(()=>localStorage.setItem('coh-theme','light'));
  else await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  const check=(ok,msg)=>{if(!ok)errors.push(p.url()+' '+msg);};
  p.on('pageerror',e=>check(false,e.message));
  p.on('console',e=>{if(e.type()==='error')check(false,e.text());});
  p.on('response',r=>check(r.status()<400,r.status()+' '+r.url()));
  await p.evaluateOnNewDocument(()=>{
    // Simulate a busy first frame. Its time stamp can be older than
    // performance.now() at the instant the callback was registered.
    if(location.pathname==='/physics/forces/'){
      const native=requestAnimationFrame;
      let first=true;
      window.requestAnimationFrame=fn=>native(ts=>{
        if(first&&fn.name==='tick'){first=false;return fn(ts-30);}
        return fn(ts);
      });
    }
    // Record the actual source type and keep the test out of the speakers.
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(to,...args){
      return to instanceof AudioDestinationNode?to:connect.call(this,to,...args);
    };
    const start=OscillatorNode.prototype.start;
    window.tones=[];
    OscillatorNode.prototype.start=function(...args){
      window.tones.push(this.type);
      return start.apply(this,args);
    };
  });
  const open=async url=>{
    await p.goto(server.baseUrl+url,{waitUntil:'load'});
    await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    check(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
  };
  const click=sel=>p.$eval(sel,b=>b.click());
  const read=sel=>p.$eval(sel,b=>b.textContent);
  await open('/learn/#journeys');
  assert.equal((await p.$$('#journeys a')).length,3);
  const paths=await p.evaluate(()=>fetch('/data/journeys.json').then(r=>r.json()).then(d=>d.journeys));
  for(const path of paths) await open(path.url);
  const course=paths.find(c=>c.id==='reality');
  await open(course.url);
  await click('[data-begin]');
  await click('[data-play]');
  assert.equal(await read('[data-play]'),'Play');
  for(let k=0;k<6;k++){
    await click(`[data-scale="${k}"]`);
    await click('[data-step]');
    const before=await read('[data-inspector]');
    await click('[data-pulse]');
    check(before!==await read('[data-inspector]'),'pulse did not change selected phase');
    if(k>=3){
      check((await read('[data-inspector]')).includes('Δ 140.37°'),'comparison with untouched copy missing');
      await click('[data-step]');

      await click('[data-zoom]');await click('[data-wind]');
      await p.focus('.pj-screen');await p.keyboard.press('ArrowLeft');
      check(await read('[data-zoom]')==='Zoom out','zoom failed');
      await click('[data-wind]');await click('[data-zoom]');
    }
  }
  await click('[data-compare]');await click('[data-step]');
  check((await read('[data-inspector]')).includes('K 1.000'),'fixed control changed');
  for(const ch of course.chapters){
    await open(ch.url+'#lesson-3');
    check(!!await p.$('#lesson-3:not([hidden])'),'deep link missed preset');
    if(ch.url.endsWith('/periodic-table/')){
      await p.waitForSelector('#pt-grid button');
      await click('#pt-reset');
      for(const element of ['H','He','Li']){
        check(await read('#pt-symbol')===element,'expected '+element+' during discovery');
        check(!await p.$eval('#pt-table',t=>t.open),'table leaked during discovery');
        await click('#pt-add');
      }
    }
    const counts=await p.evaluate(async()=>{
      const result={steps:0,terms:0,errors:[]};
      const $$=s=>[...document.querySelectorAll(s)];
      const test=(ok,msg)=>{if(!ok)result.errors.push(msg);};
      const fits=()=>document.documentElement.scrollWidth<=innerWidth+1;
      const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const links=$$('.pj-walk nav a');
      for(const a of links) {
        const signal=new Promise(r=>window.addEventListener('physics:lesson',e=>r(e.detail.index),{once:true}));
        a.click();
        const index=await Promise.race([signal,new Promise(r=>setTimeout(()=>r(-1),1250))]);
        test(index===result.steps,'wrong experiment for '+a.hash);
        const visible=$$('.pj-task:not([hidden])');
        test(visible.length===1 && '#'+visible[0].id===a.hash,'step not visible');
        const summary=visible[0].querySelector('summary');
        summary.click();test(summary.parentElement.open,'explanation failed to open');summary.click();
        document.querySelector('#lab').scrollIntoView({behavior:'instant'});
        await frame();test(fits(),'overflow on '+a.hash);
        const message=visible[0].querySelector('textarea').value;
        test(message.includes(location.pathname+a.hash)&&message.includes('/data/physics/guides/'),'context missing from tutor brief');
        result.steps++;
      }
      test(!document.querySelector('.katex-error'),'KaTeX rendering error');
      for(const eq of $$('.physics-lab .math-block')){
        for(let el=eq;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
        const symbols=eq.querySelectorAll('.eq-symbol[data-symbol]');
        test(symbols.length>0,'missing coloured terms');
        for(const s of symbols){
          s.click();
          const detail=eq.querySelector('.eq-detail.visible');
          test(!!detail?.querySelector('.pronounce')?.textContent,'missing explanation '+s.dataset.symbol);
          result.terms++;
        }
      }
      await frame();test(fits(),'overflow with mathematics expanded');
      for(const el of $$('.physics-lab canvas')){
        if(el.getClientRects().length) test(el.clientWidth>0&&el.clientHeight>0,'empty canvas '+el.id);
      }
      return result;
    });
    if(ch.url.endsWith('/geometry/')){
      await p.evaluate(()=>{location.hash='lab';});
      await p.$eval('#knob-0',el=>{el.value=42;el.dispatchEvent(new Event('input'));});
      await click('.pj-fieldnote a');
      await p.waitForFunction(()=>location.hash==='#lesson-6');
      check((await p.$eval('#knob-0',el=>Number(el.value)))===42,'return link reset the experiment');
    }
    counts.errors.forEach(err=>check(false,err));
    steps+=counts.steps;terms+=counts.terms;
    const extra={
      motion:['[data-step]','[data-reset]'],
      order:['[data-action]','[data-step]','[data-compare]'],
      rotation:['[data-action]'],geometry:['[data-action]'],primitive:['[data-action]','[data-step]'],
      'black-holes':['[data-bh-mode="rays"]','[data-bh-mode="clocks"]','[data-bh-mode="message"]','[data-bh-mode="echo"]'],
      'cosmic-dawn':['[data-cd-mode=wave]','[data-cd-mode=sky]','[data-cd-mode=history]'],
      spacetime:['[data-st-mode="cone"]','[data-st-mode="fan"]','[data-st-mode="paths"]','[data-st-mode="scores"]'],
      forces:['[data-fc-mode="loop"]','[data-fc-mode="running"]','[data-fc-model="extended"]'],
      'periodic-table':['[data-pt-model="shared"]','#pt-next','#pt-nist','#pt-table > summary'],
      particles:['[data-ptcl-scene="birth"]','#ptcl-step'],
      life:['[data-life-tick="740"]'],intelligence:['[data-intel-picture="boat"]','#intel-end','#intel-swap'],
      nuclei:['[data-wraps="4"]','#nu-raise'],chemistry:['[data-ch-sign="-1"]','#ch-minimum'],
    };
    for(const sel of extra[ch.url.split('/')[2]]||[]) await click(sel);
    if(ch.url.endsWith('/motion/')){
      await p.$eval('.pj-screen',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await p.click('[data-action]');
      check((await p.evaluate(()=>window.tones)).includes('sine'),'missing sine voice');
      await click('[data-reset]');
    }
    if(ch.url.endsWith('/black-holes/')){
      await p.$eval('#bh-collapse',box=>{box.open=true;});
      await click('#bh-collapse [data-jump]:nth-of-type(4)');
      check((await read('#bh-collapse [data-size]')).includes('Surface 1.00'),'collapse did not reach surface');
    }
    if(ch.url.includes('periodic-table')) {
      await p.waitForSelector('#pt-grid button');
      check((await p.$$('#pt-grid button')).length===118,'table missing elements');
    }
  }
  await open(course.url);
  check((await p.$eval('[data-resume]',a=>a.href)).endsWith('/intelligence/#lesson-6'),'resume missed final chapter');
  console.log(`${desktop?'Desktop':'Mobile'} · ${steps} steps, ${terms} interactive terms, ${errors.length} problems`);
  if(errors.length)console.log(errors.slice(0,30));
  assert.equal(errors.length,0);
} finally { await browser.close();await server.close(); }
