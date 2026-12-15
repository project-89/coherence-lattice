// Exercise what a learner actually receives, including the route advertised to agents.
import assert from 'node:assert/strict';
import path from 'node:path';
import { startServer } from './lib/server.mjs';
import { launchBrowser } from './lib/browser.mjs';

const desktop = process.argv.includes('--desktop');
const server = await startServer(path.resolve('dist'));
const {browser} = await launchBrowser();
const errors = [];
try {
  const page = await browser.newPage();
  const open = async url => {
    await page.goto(server.baseUrl+url, {waitUntil:'load'});
    await page.evaluate(()=>document.fonts.ready);
  };
  const check = (ok,message) => { if(!ok) errors.push(page.url()+' '+message); };
  page.on('pageerror', e=>check(false,e.message));
  page.on('console',msg=>{if(msg.type()==='error')check(false,msg.text());});
  page.on('response', res=>check(res.status()<400, res.status()+' '+res.url()));
  await page.setViewport(desktop ? {width:1366,height:900} : {width:375,height:810});
  if(desktop) await page.evaluateOnNewDocument(()=>localStorage.setItem('coh-theme','light'));
  else await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await open('/curriculum/#maths');
  const guide = await page.evaluate(()=>fetch('/data/curriculum.json').then(r=>r.json()));
  const all = guide.courses.flatMap(c=>c.lessons.map(l=>l.url));
  assert.equal(await page.$eval('#maths',el=>el.open),true);
  for (const term of ['linear algebra','SO(3)','InfoNCE','LayerNorm','coherence ascent','ZeroNN']){
    const found=await page.$eval('#find-lesson',(input,t)=>{
      input.value=t;input.dispatchEvent(new Event('input'));
      return document.querySelectorAll('.course-part[open] li:not([hidden])').length;
    },term);
    check(found>0,'no matches for '+term);
  }
  await page.$eval('#find-lesson',el=>{el.value='';el.dispatchEvent(new Event('input'));});
  await page.type('#find-lesson','complex numbers');
  check(await page.$eval('#maths a[href$="/05-complex-numbers.html"]',a=>!!a.getClientRects().length),'unfindable number lesson');
  await page.type('#find-lesson','noresult');
  await page.click('#no-lessons button');
  await page.click('#expand-courses');
  check(await page.$$eval('.course-part[open]',els=>els.length)===guide.courses.length,'cannot expand chapters');
  let maths=0, diagrams=0, symbols=0, controls=0, sounds=0;
  await page.evaluateOnNewDocument(()=>{
    // Observe Web Audio creation without listening or sending it to an audio device.
    const original = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function(to,...args){
      return to instanceof AudioDestinationNode ? to : original.call(this,to,...args);
    };
    const start = OscillatorNode.prototype.start;
    window.testVoices=[];
    window.toneRates=[];
    const set=AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime=function(value,...args){
      const i=window.toneRates.findIndex(rate=>rate.param===this);
      if(i>=0)window.toneRates[i].hz=value;
      return set.call(this,value,...args);
    };
    OscillatorNode.prototype.start = function(...args){
      window.testVoices.push(this.type);
      window.toneRates.push({param:this.frequency});
      return start.apply(this,args);
    };
  });
  for (const [i,url] of all.entries()) {
    await open(url);
    const lesson = await page.evaluate(file=>fetch(file).then(r=>r.json()),guide.lessons[url].file);
    const issues = await page.evaluate(async ({lesson,prev,next})=>{
      const results=[];
      function test(ok,message){if(!ok)results.push(message);}
      const $ = q=>document.querySelector(q);
      for (const [rel,target] of Object.entries({prev,next})) {
        const anchor=$('.nav-links .'+rel);
        test((anchor ? new URL(anchor.href).pathname : undefined)===target,'wrong '+rel+' from syllabus');
      }
      test($('.study-reflection')?.dataset.studyUrl===lesson.url,'bad lesson topic');
      if(lesson.activity){
        const activity=document.getElementById(lesson.activity);
        test(!!activity,'missing #'+lesson.activity);
        activity?.scrollIntoView({block:'center',behavior:'instant'});
      }
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      test(document.documentElement.scrollWidth<=innerWidth+1,'page spills to '+document.documentElement.scrollWidth);
      test(!$('.katex-error'),'KaTeX error');
      const zoom = $('.figure-magnify');
      if(zoom && innerWidth<760){
        zoom.click();
        const frame=document.getElementById(zoom.getAttribute('aria-controls'));
        test(frame.scrollWidth>frame.clientWidth,'diagram cannot expand');
        zoom.click();
      }
      let tried=0;
      if(!lesson.url.startsWith('/curriculum/maths/')){
        // Only the public activity elements listed in the local guide.
        for(const {id,element} of lesson.instruments){
          const el=document.getElementById(id);
          if(!el||el.disabled||el.closest('form'))continue;
          if(element==='button'){
            el.click();
            if (id==='crit-pause') {
              const snapshot=()=>[...document.querySelectorAll('#crit-body tr')].slice(0,3).map(tr=>tr.textContent).join('');
              const before=snapshot(), grid=$('#crit-k');
              grid.value='0';
              grid.dispatchEvent(new Event('input',{bubbles:true}));
              test($('#crit-limit-cycle').getAttribute('aria-pressed')==='true','pause changed the selected shape');
              test(before && snapshot()===before,'changing the independent grid moved a paused path');
            }
          } else if(el.type==='range'){
            const initial=el.value;
            for(const value of [el.min,el.max,initial]){
              el.value=value;
              el.dispatchEvent(new Event('input',{bubbles:true}));
              el.dispatchEvent(new Event('change',{bubbles:true}));
            }
          } else if(element==='select' && el.options.length>=2){
            el.selectedIndex=el.selectedIndex===0 ? 1:0;
            el.dispatchEvent(new Event('change',{bubbles:true}));
          } else continue;
          tried++;
        }
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        test(document.documentElement.scrollWidth<=innerWidth+1,'overflow after using controls');
        for(const node of document.querySelectorAll('figure .readout, .instrument output')){
          test(!/\b(NaN|undefined)\b/.test(node.textContent),'invalid '+node.id+' '+node.textContent);
        }
      }
      if(lesson.url.endsWith('/00-phase-and-sound.html')){
        for(const sound of document.querySelectorAll('button.sound-toggle')){
          sound.closest('figure').scrollIntoView({block:'center',behavior:'instant'});
          sound.click();
          await new Promise(r=>setTimeout(r,160));
          test(sound.getAttribute('aria-pressed')==='true','sound start');
          sound.click();
          test(sound.getAttribute('aria-pressed')==='false','sound stop');
        }
        test(testVoices.length===5&&testVoices.every(t=>t==='sine'),'expected five sine voices');
      }
      if(lesson.url.endsWith('04-chladni-lab.html')){
        const controls=$('#fig-duet');
        controls.scrollIntoView({block:'center',behavior:'instant'});
        const sound=controls.querySelector('button.sound-toggle');
        const pause=()=>new Promise(r=>setTimeout(r,100));
        const set=(sel,v)=>{
          const el=$(sel);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
        };
        set('#duet-f-slider',2.7);
        set('#duet-d-slider',3);
        set('#duet-k-slider',0);
        sound.click();
        await pause();
        test(Math.abs(toneRates[0].hz-2700)<.01&&Math.abs(toneRates[1].hz-2781)<.01,'uncoupled tones');
        set('#duet-k-slider',2.5);
        for(let i=0;i<24&&Math.abs(toneRates[0].hz-toneRates[1].hz)>.01;i++)await pause();
        test(Math.abs(toneRates[0].hz-2740.5)<.01&&Math.abs(toneRates[1].hz-2740.5)<.01,'tones did not converge');
        sound.click();
        const canvas=$('#canvas-explorer'); canvas.focus();
        for (const key of ['ArrowRight','Enter']) canvas.dispatchEvent(new KeyboardEvent('keydown',{key}));
        await pause();
        test($('#exp-readout').textContent.includes('1 finger'),'keyboard damping spot');
      }
      return {results,zoom:!!zoom,tried,sounds:testVoices.length};
    },{lesson,prev:all[i-1],next:all[i+1]});
    for(const result of issues.results) check(false,result);
    controls+=issues.tried; sounds+=issues.sounds;
    if(issues.zoom)diagrams++;
    if(!url.startsWith('/curriculum/maths/'))continue;
    maths++;
    const result=await page.evaluate(async ()=>{
      const figure=document.querySelector('.instrument');
      const $=sel=>figure.querySelector(sel);
      const svg=$('svg'), read=()=>$('#reading').value;
      const initial=read(), faults=[];
      const validate=()=>{
        if(!read()||/NaN|Infinity|undefined/.test(read()+svg.innerHTML))faults.push('invalid numeric output');
      };
      validate();
      for(const el of figure.querySelectorAll('input')){
        const values=[];
        for(const v of [el.min,el.max]){
          el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));validate();
          values.push(read()+svg.innerHTML);
        }
        if(values[0]===values[1])faults.push(el.id+' never changes');
      }
      for(const btn of figure.querySelectorAll('[data-example]')){btn.click();validate();}
      $('#reset-scene').click();
      if(read()!==initial)faults.push('reset diverged');
      const play=$('#play-scene');
      if(play){
        const input=$('#param'+play.dataset.index);
        input.value=input.min; input.dispatchEvent(new Event('input',{bubbles:true}));
        const before=read()+svg.innerHTML;
        play.click();await new Promise(r=>setTimeout(r,Number(input.max)===5 ? 850 : 165));
        if(play.textContent!=='Pause'||before===read()+svg.innerHTML)faults.push('no motion');
        play.click();
      }
      const syms=[...document.querySelectorAll('.eq-symbol[data-symbol]')];
      if(!syms.length)faults.push('no rendered symbols');
      for(const s of syms){
        s.dispatchEvent(new MouseEvent('click',{bubbles:true}));
        if(!s.classList.contains('active')||!document.querySelector('.eq-has-focus .description')?.textContent) faults.push('missing symbol '+s.dataset.symbol);
        s.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
      }
      return {faults, symbols:syms.length};
    });
    for(const resultText of result.faults)check(false,resultText);
    symbols+=result.symbols;
  }
  console.log({lessons:all.length,maths,diagrams,symbols,controls,sounds});
  if(errors.length){console.error(errors); process.exitCode=1;}
} finally {
  await browser.close();
  await server.close();
}
