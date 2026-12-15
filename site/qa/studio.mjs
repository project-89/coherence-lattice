import assert from 'node:assert/strict';
import path from 'node:path';
import {startServer} from './lib/server.mjs';
import {launchBrowser} from './lib/browser.mjs';

const desktop=process.argv.includes('--desktop');
const server=await startServer(path.resolve('dist'));
const {browser}=await launchBrowser();
const errors=[];
let count=0,terms=0;
try{
  const p=await browser.newPage();
  await p.setViewport(desktop?{width:1366,height:900}:{width:360,height:810});
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await p.evaluateOnNewDocument(light=>{
    if(light)localStorage.setItem('coh-theme','light');
    // Verify the oscillator waveform without making the machine play sound.
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(dest,...rest){
      return dest instanceof AudioDestinationNode?dest:connect.call(this,dest,...rest);
    };
    const start=OscillatorNode.prototype.start;
    window.tones=[];
    OscillatorNode.prototype.start=function(...args){window.tones.push(this.type);return start.apply(this,args);};
  },desktop);
  p.on('pageerror',e=>errors.push(p.url()+' '+e.message));
  p.on('console',e=>{if(e.type()==='error')errors.push(p.url()+' '+e.text());});
  const open=async url=>{
    await p.goto(server.baseUrl+url,{waitUntil:'load'});
    await p.evaluate(()=>document.fonts.ready);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),url+' viewport');
  };
  const click=s=>p.$eval(s,e=>e.click());
  const read=s=>p.$eval(s,e=>e.textContent);
  const base='/curriculum/studio/';
  await open(base);
  const books=await p.evaluate(()=>fetch('/data/studio.json').then(r=>r.json()).then(g=>g.courses));
  assert.equal((await p.$$('.st-volume')).length,books.length);
  await p.type('.st-find input','Clifford');
  assert.ok((await p.$$('.st-volume:not([hidden])')).length<books.length);
  assert.ok(await p.$('.st-volume[data-book-id="clifford"]:not([hidden])'));
  for(const b of books){
    await open(b.url);
    await p.waitForSelector('[data-ready="true"].st-book',{timeout:6000});
    const report=await p.evaluate(async guide=>{
      const {examples}=await fetch(guide).then(r=>r.json());
      const $=s=>document.querySelector(s);
      const check=(b,s)=>{if(!b)throw new Error(guide+' '+location.hash+' '+s);};
      const goto=async hash=>{
        if(location.hash===hash)return;
        const change=new Promise(r=>window.addEventListener('hashchange',r,{once:true}));
        location.hash=hash;
        await change;
        check($('.st-topic:not([hidden])')?.id===hash.slice(1),'wrong experiment');
      };
      let terms=0;
      const symbols=node=>{
        const termsInNode=node.querySelectorAll('.eq-symbol[data-symbol]');
        check(termsInNode.length>=2,'missing terms');
        for(const term of termsInNode){
          term.click();
          check(term.closest('.math-block').querySelector('.eq-detail.visible .pronounce')?.textContent,'no pronunciation for '+term.dataset.symbol);
          terms++;
        }
        check(document.documentElement.scrollWidth<=innerWidth+1,'equation overflow');
      };
      for(const [i,l] of examples.entries()){
        await goto('#lesson-'+(i+1));
        const topic=$('.st-topic:not([hidden])');
        const one=s=>topic.querySelector(s);
        check(one('h2').textContent===l.title,'title');
        const display=one('.st-diagram');
        check(display.clientWidth>0&&display.clientHeight>=195&&display.getAttribute('aria-label').length>8,'missing illustration');
        const slider=one('[type=range]');
        for(const value of [l.min,l.max,l.to]){
          slider.value=value;slider.dispatchEvent(new Event('input'));
          check(Math.abs(Number(one('[data-x]').textContent)-value)<1e-6,'slider');
        }
        const output=Number(one('[data-y]').textContent);
        check(Math.abs(output-l.check)<=.000002+.00001*Math.abs(l.check),'graph output '+output+' vs '+l.check);
        one('[data-reset]').click();
        check(+slider.value===l.from,'reset');
        one('.st-formula summary').click();
        symbols(one('.st-formula'));
        one('form input').value='1/0';one('form').requestSubmit();
        check(one('form [role=status]').textContent.includes('fraction'),'invalid entry');
        one('form input').value=String(output);one('form').requestSubmit();
        check(one('form [role=status]').textContent.startsWith('Yes'), 'answer '+output);
        one('[data-choice=no]').click();
        check(one('.st-test [role=status]').textContent.startsWith('Try again'),'feedback');
        one('[data-choice=yes]').click();
        check(one('.st-test [role=status]').textContent.startsWith('Yes'),'correction');
        check(document.documentElement.scrollWidth<=innerWidth+1,'overflow after solution');
      }
      await goto('#derive');
      for(const line of document.querySelectorAll('[data-line]')){
        check(!line.hidden,'derivation blocked');
        symbols(line);
        const wrong=line.querySelector('[data-choice=no]');
        if(wrong){
          wrong.click();check(!line.querySelector('.st-choose').hidden,'advanced incorrectly');
          line.querySelector('[data-choice=yes]').click();
        }
      }
      check(!$('.st-boundary').closest('section').hidden,'no boundary');
      $('[data-undo]').click();check($('.st-boundary').closest('section').hidden,'undo');
      $('[data-reset-moves]').click();check($('[data-undo]').disabled,'reset');
      await goto('#research');
      check($('#research textarea').value.includes(guide),'agent brief');
      check(!$('.katex-error'),'KaTeX error');
      await goto('#lesson-1');
      check($('.st-diagram').clientWidth>0,'lost drawing after return');
      return {terms,count:examples.length};
    },b.guide);
    count+=report.count;terms+=report.terms;
    if(b.id==='algebra'){
      await p.$eval('.st-plot',e=>e.scrollIntoView({block:'center',behavior:'instant'}));
      await click('[data-play]');
      await p.waitForFunction(()=>+document.querySelector('[data-x]').textContent!==3,{timeout:5000});
      await click('[data-play]');await click('[data-track]');
      await open(base);assert.match(await read('[data-resume-book]'),/equations/);
      await open(await p.$eval('[data-resume-book]',e=>e.pathname+e.hash));
      await p.waitForSelector('.st-book[data-ready]');
      assert.ok(await p.$('.st-outline a[data-solved]'));
      await open(base);await click('[data-forget]');
      assert.ok(await p.$('.st-return[hidden]'));
    }
  }
  await open('/physics/ocean/');
  await p.waitForSelector('#oc-sea[data-drawn]');
  await click('#oc-config');
  await p.select('#oc-scale','768');
  await p.waitForSelector('#oc-sea[data-drawn="589824"]');
  await click('#oc-close');await click('#oc-step');
  assert.equal(await read('#oc-ticks'),'1');
  await click('[data-oc-try=nudge]');
  await click('#oc-step');
  assert.match(await read('#oc-reading'),/Changed.*5$/);
  await click('[data-oc-arm=difference]');
  assert.match(await read('#oc-reading'),/gap/);
  await click('[data-oc-arm=live]');
  await click('#oc-audio');await click('#oc-play');
  await p.waitForFunction(()=>window.tones.length>0,{timeout:4000});
  assert.ok(await p.evaluate(()=>window.tones.every(t=>t==='sine')));
  await click('#oc-audio');
  await open('/physics/clifford/');
  await click('[data-cf-angle="90"]');
  assert.match(await read('#cf-area'),/1.00/);
  await click('[data-cf-guess=area]');await click('[data-cf-mix=alternating]');
  await click('#cf-finish');await click('#cf-undo');
  await click('#cf-negate');await click('#cf-compensate');
  for(const url of ['/physics/clifford/','/physics/elements/','/physics/ocean/']){
    await open(url);
    terms+=await p.evaluate(()=>{
      const symbols=document.querySelectorAll('main .math-block .eq-symbol[data-symbol]');
      if(!symbols.length)throw Error('No clickable symbols on '+location.href);
      for(const s of symbols){
        s.click();
        if(!s.closest('.math-block').querySelector('.eq-detail.visible .pronounce')?.textContent)throw Error(s.dataset.symbol);
      }
      return symbols.length;
    });
  }
  assert.equal(count,183);
  assert.deepEqual(errors,[]);
  console.log(desktop?'Desktop':'Mobile',{notebooks:books.length,examples:count,terms,errors:errors.length});
}finally{await browser.close();await server.close();}
