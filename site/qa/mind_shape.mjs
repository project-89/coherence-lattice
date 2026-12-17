// Run npm run build, then npm run qa:mind. Pass -- --cover to regenerate
// the share card from the local interactive illustration.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {launchBrowser} from './lib/browser.mjs';
import {readLink} from '../src/js/genesis/links.js';
import {startServer} from './lib/server.mjs';

const server=await startServer(fileURLToPath(new URL('../dist/',import.meta.url)));
const essay=server.baseUrl+'/labs/what-shape-is-a-mind.html';
const paper=server.baseUrl+'/papers/geometry-of-consciousness/';
const issues=[];
let browser;
try {
  ({browser}=await launchBrowser());
  const page=await browser.newPage();
  page.setDefaultTimeout(8000);
  page.on('response',r=>{if(r.status()>=400)issues.push([r.status(),r.url()]);});
  page.on('pageerror',e=>issues.push(e.message));
  page.on('request',r=>{
    if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(essay).origin)issues.push(r.url());
  });
  if(process.argv.includes('--cover')) {
    await cover(page,fileURLToPath(new URL('../src/labs/mind-shape/cover.png',import.meta.url)));
    console.log('Rendered the sharing image. Rebuild before releasing.');
  }
  const click=sel=>page.click(sel);
  const read=sel=>page.$eval(sel,el=>el.textContent.trim());
  const scrub=(sel,x)=>page.$eval(sel,(el,v)=>{
    el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));
  },x);
  const settled=async()=>{
    await page.waitForSelector('html.instruments-ready.touch-ready #circuits:not([hidden])');
    await page.waitForSelector('#switchboard:not([hidden])');
    await page.waitForSelector('#sleep-results:not([hidden])');
    await page.evaluate(()=>document.fonts.ready);
  };
  const fits=async where=>{
    const excess=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(excess<=1,where+' overflows by '+excess);
  };
  const motion=value=>page.emulateMediaFeatures([{name:'prefers-reduced-motion',value}]);
  await motion('reduce');
  for(const width of [320,390,768,1440]){
    await page.setViewport({width,height:850,hasTouch:width<500,deviceScaleFactor:width===390?2:1});
    await page.goto(essay);
    await settled();
    await fits('Initial view '+width);
    const theme=()=>page.evaluate(()=>document.documentElement.dataset.theme);
    const before=await theme();
    await click('#wsm-theme-toggle');
    assert.notEqual(before,await theme());
    // A real touch near three o'clock must select clock 9 in both rings.
    // Keep the animation off on arrival, even when it was in motion on a
    // previous visit. Readers can still scrub every simulated step.
    const value=sel=>page.$eval(sel,e=>e.value);
    assert.equal(await value('#touch [data-time]'),'252');
    assert.equal(await read('#touch [data-play]'),'Replay');
    const aim=async(sel,dir)=>{
      await page.$eval(sel,e=>e.scrollIntoView({block:'center'}));
      const {x,y,width:w,height:h}=await (await page.$(sel)).boundingBox();
      const point=[x+w*(.5+dir*.42),y+h*.5];
      if(width===390)await page.touchscreen.tap(...point);
      else await page.mouse.click(...point);
    };
    await aim('#cut-ring',1);
    assert.equal(await value('#touch-site'),'9');
    assert.equal(await page.$eval('#whole-ring',el=>el.getAttribute('aria-valuenow')),'9');
    await aim('#whole-ring',-1);
    assert.equal(await value('#touch-site'),'25');
    await page.focus('#cut-ring');
    await page.keyboard.press('End');
    assert.equal(await value('#touch-site'),'32');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await value('#touch-site'),'31');
    await page.keyboard.press('Home');
    assert.equal(await value('#touch-site'),'1');
    await click('#how-to-touch>summary');
    const results=()=>Promise.all(['#whole-result','#cut-result','#whole-tip','#cut-tip'].map(read));
    const original=await results();
    assert.ok(Number(original[0])>0 && Number(original[2])>0);
    assert.equal(original[1],'0');
    assert.equal(original[3],'0');
    await click('#cut-links');
    assert.equal(await read('#second-ring-label'),'Reconnected');
    assert.deepEqual(await results(),[original[0],original[0],original[2],original[2]]);
    await click('#cut-links');
    await click('#no-touch');
    assert.deepEqual(await results(),['0','0','0','0']);
    assert.equal(new URL(await page.$eval('#touch-lab',el=>el.href)).searchParams.get('amplitude'),'0');
    await click('#no-touch');
    assert.deepEqual(await results(),original);
    await scrub('#touch-site',32);
    await scrub('#radius',3);
    assert.equal(await read('#probe-number'),'4');
    await scrub('#probe-time',2);
    assert.equal(await value('#touch [data-time]'),'2');
    assert.deepEqual(await results(),['0','0','0','0']);
    await scrub('#touch [data-time]',180);
    assert.equal(await value('#probe-time'),'180');
    assert.ok(Number(await read('#whole-tip'))>0);
    assert.equal(await read('#cut-tip'),'0');
    const linked=async sel=>readLink(await page.$eval(sel,e=>e.href)).row;
    const touch=await linked('#touch-lab');
    assert.deepEqual([touch.trial.initial.site,touch.trial.initial.radius,touch.trial.cursor,touch.view],[32,3,180,'cut']);
    await click('#touch [data-reset]');
    assert.equal(await read('#touch-tick'),'before the touch');
    await click('#how-to-touch>summary');

    const choose=async rule=>click('[name="response-rule"][value="'+rule+'"]');
    const ink=sel=>page.$eval(sel,e=>getComputedStyle(e).color);
    assert.notEqual(await ink('#ab-turn'),await ink('#ba-turn'));
    assert.equal(await ink('#ab-turn'),await ink('.chart-key .ab'));
    assert.equal(await ink('#ba-turn'),await ink('.chart-key .ba'));
    assert.equal(await read('#order-reading'),'Total response at A');
    await choose('linear');
    assert.ok(Number(await read('#order-gap'))>0);
    await click('#subtract');
    assert.equal(await read('#order-reading'),'Interaction left at A');
    assert.deepEqual(await Promise.all(['#ab-turn','#ba-turn','#order-gap'].map(read)),['0','0','0']);
    await choose('sine');
    assert.ok(Number(await read('#order-gap'))>0);
    assert.match(await read('#order-note'),/fixed links/);
    await choose('living');
    assert.ok(Number(await read('#order-gap'))>0);
    await scrub('#interval',0);
    assert.equal(await read('#order-gap'),'0');
    await scrub('#interval',16);
    await scrub('#order [data-time]',12);
    assert.equal(await read('#order-gap'),'0');
    await scrub('#order [data-time]',126);
    assert.ok(Number(await read('#order-gap'))>0);
    const order=await linked('#order-lab');
    assert.deepEqual([order.trial.initial.lag,order.trial.initial.rule,order.trial.cursor,order.view],[16,'living',126,'signal']);
    for (const [mode,self,all] of [['linear',20,0],['adaptive',20,20],['observer',0,0]]) {
      await click('[name="design"][value="'+mode+'"]');
      assert.equal(await read('#self-count'),self+' / 20');
      assert.equal(await read('#all-count'),all+' / 20');
      assert.equal(await page.$eval('#circuits .steer',e=>getComputedStyle(e).display==='none'),mode==='observer');
    }

    await click('#snapshot>summary');
    assert.equal(await read('#motion-a'),'A');
    if (width===390) await page.tap('#nudge [data-play]');
    else await click('#nudge [data-play]');
    assert.equal(await read('#motion-a'),'Turns left');
    assert.equal(await read('#motion-b'),'Turns right');
    await click('#same-spin');
    assert.match(await read('#nudge-note'),/coincide/);
    await click('#nudge [data-reset]');
    assert.equal(await read('#motion-a'),'A');
    await page.focus('#push-angle');
    await page.keyboard.press('ArrowRight');
    assert.equal(await read('#direction-value'),'1°');
    await scrub('#nudge [data-time]',510);
    assert.equal(await read('#motion-b'),'Turns left');
    await click('#cloud-b');
    assert.equal(await read('#nudge [data-play]'),'Nudge again');

    await click('#transport>summary');
    for(const caption of ['First leg','Second leg','Last leg','Back home']) {
      if(caption==='First leg') await scrub('#journey [data-time]',100);
      else await click('#next-corner');
      assert.ok((await read('#travel-note')).startsWith(caption));
    }
    assert.equal(await read('#round-angle output'),'90°');
    await click('#backward');
    assert.equal(await read('#round-angle output'),'-90°');
    await scrub('#loop-width',125);
    assert.equal(await read('#round-angle output'),'-125°');
    assert.equal(await read('#flat-angle output'),'0°');
    await click('#journey [data-reset]');
    assert.equal(await read('#round-angle output'),'Start');
    await click('#journey [data-play]');
    assert.equal(await read('#round-angle output'),'-125°');
    await click('#passive summary');
    assert.equal(await page.$$eval('#measures tr',rows=>rows.length),16);
    assert.match(await read('#measures tr:nth-child(2)'),/9.3%/);

    for(const [key,targets,alarms] of [['F_pass',99,20],['L_poised',98,19],['late_C_pass',98,0],['S_pass',99,41]]) {
      await click('[value='+key+']');
      assert.equal(await read('#target-count'),targets+' / 100');
      assert.equal(await read('#decoy-count'),alarms+' / 220');
      assert.equal(await page.$$eval('.dots .lit',dots=>dots.length),targets+alarms);
      const decoys=await linked('#decoys-lab');
      const omitted={F_pass:'order',L_poised:'loops',late_C_pass:'complex',S_pass:'steering'};
      assert.equal(decoys.trial.initial[omitted[key]],false);
      assert.equal(decoys.trial.initial.path,false);
      assert.equal(Object.values(decoys.trial.initial).filter(Boolean).length,3);
      await click('#restore');
      assert.equal(await read('#decoy-count'),'0 / 220');
    }
    await page.evaluate(()=>document.querySelectorAll('details').forEach(el=>el.open=true));
    await fits('All notes open '+width);
    console.log('Pass · touch, cuts, sham, zoom, order, loops, original illustrations, keyboard, reduced motion, sleep and recount',width);
  }

  await motion('no-preference');
  await page.goto(essay);
  await settled();
  await page.waitForFunction(()=>Number(document.querySelector('#touch [data-time]').value)>2);
  await click('#touch [data-play]');
  assert.equal(await read('#touch [data-play]'),'Continue');
  await click('#touch [data-play]');
  await page.$eval('#order',el=>el.scrollIntoView({block:'center'}));
  await page.waitForFunction(()=>document.querySelector('#touch [data-play]').textContent==='Continue');
  for(const sel of ['#nudge','#journey','#order']){
    if (sel!=='#order') await click(sel==='#nudge'?'#snapshot>summary':'#transport>summary');
    await click(sel+' [data-play]');
    await page.waitForFunction(s=>Number(document.querySelector(s+' [data-time]').value)>5,{},sel);
    await click(sel+' [data-play]');
    assert.equal(await read(sel+' [data-play]'),'Continue');
  }
  await page.goto(essay+'#passive');
  await settled();
  assert.ok(await page.$eval('#passive',el=>el.open));
  await Promise.all([page.waitForNavigation(),click('#invitation a.primary')]);
  assert.equal(page.url(),paper+'#participate');
  await page.waitForSelector('.paper-steps [data-brief]:not([hidden])');
  // Force clipboard refusal on this test page, as on a phone over plain HTTP.
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
  assert.deepEqual(await page.$$eval('.paper-steps summary',els=>els.map(e=>e.textContent)),['Understand','Reproduce','Challenge','Extend']);
  await click('.paper-steps details:nth-child(3) summary');
  await click('[data-brief=Challenge]');
  const brief=await page.$eval('.paper-steps textarea',el=>el.value);
  assert.ok(brief.includes(paper+'edition.json') && brief.includes(paper+'files/GEOMETRY_OF_CONSCIOUSNESS.md'));
  assert.match(brief,/Challenge .+ @ [0-9a-f]{40}/);
  assert.match(brief,/simpler system/);
  await fits('Paper detail and agent prompt');
  await page.setViewport({width:375,height:820,hasTouch:true});
  await page.goto(essay+'#question');
  await settled();
  await Promise.all([page.waitForNavigation(),click('#question a[href$="#shape"]')]);
  assert.equal(page.url(),paper+'read/#shape');
  const key=id=>'#shape button[data-symbol="mindRead'+id+'"]';
  await page.waitForSelector(key('Connection'));
  await page.focus(key('Connection'));
  await page.keyboard.press('Enter');
  assert.match(await read('#shape .eq-detail .pronounce'),/nabla/);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.$eval(key('Response'),el=>document.activeElement===el),true);
  assert.match(await read('#shape .eq-detail .description'),/gently/);
  await page.keyboard.press('Escape');
  assert.equal(await page.$('#shape .eq-detail.visible'),null);
  await page.tap(key('Connection'));
  await Promise.all([page.waitForNavigation(),click('#shape .eq-detail a')]);
  assert.equal(page.url(),essay+'#journey');
  await settled();
  assert.ok(await page.$eval('#transport',el=>el.open));
  await page.waitForSelector('#globe',{visible:true});
  for (const [target,note] of [['nudge','snapshot'],['order-lab','subtraction'],['whole-hands','how-to-touch']]) {
    await page.goto(essay+'#'+target);
    await settled();
    assert.ok(await page.$eval('#'+note,el=>el.open));
    await page.waitForSelector('#'+target,{visible:true});
  }

  // The controls should open actual paused runs in the full laboratory.
  for(const [sel,note,tick,title] of [
    ['#touch-lab','how-to-touch',180,'Where does a touch go?'],
    ['#order-lab','subtraction',113,'Does the order of a touch matter?'],
    ['#decoys-lab','recount',0,'Which systems can fool the test?'],
  ]) {
    await page.goto(essay+'#'+note);
    await settled();
    if (tick===180) await scrub('#probe-time',tick);
    if (tick===113) await scrub('#order [data-time]',tick);
    if (!tick) await click('[value="F_pass"]');
    await Promise.all([page.waitForNavigation(),click(sel)]);
    await page.waitForFunction(q=>document.getElementById('question')?.textContent===q,{},title);
    assert.equal(await page.$eval('#timeline',el=>Number(el.value)),tick);
    assert.equal(await page.$eval('#play',el=>el.title),'Play');
  }
  await page.setViewport({width:320,height:760,hasTouch:true});
  await page.goto(paper+'#paper-eq-heading');
  await page.waitForSelector('#eq-paper-goc .eq-symbol[data-symbol="mindQuiet"]');
  await page.evaluate(()=>document.fonts.ready);
  const math='#eq-paper-goc ';
  assert.ok(await page.$eval(math+'.katex-display',e=>e.scrollWidth<=e.clientWidth+1));
  assert.ok(await page.$eval(math+'[data-symbol="mindQuiet"]',e=>{
    const right=e.getBoundingClientRect();
    const first=e.closest('.math-block').querySelector('[data-symbol="mindEarly"]').getBoundingClientRect();
    return first.bottom<=right.top;
  }),'small-screen terms must fit on their own lines');
  await page.tap(math+'.eq-symbol[data-symbol="mindQuiet"]');
  assert.match(await read(math+'.eq-detail .pronounce'),/empty set/);
  await page.tap(math+'.eq-symbol[data-symbol="order_gap"]');
  await Promise.all([page.waitForNavigation(),click(math+'.eq-detail a')]);
  assert.equal(page.url(),essay+'#order');
  await settled();
  await page.goto(paper+'read/');
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.$$eval('.paper-reader h1',els=>els.length),1);
  await fits('Manuscript');
  await page.setJavaScriptEnabled(false);
  await page.goto(essay);
  assert.ok(await page.$('#sources a[href*="/read/"]'));
  assert.match(await read('#essay'),/220/);
  assert.equal(await page.$eval('#switchboard',el=>el.hidden),true);
  assert.equal(await page.$eval('#touch .paired',el=>getComputedStyle(el).display),'none');
  assert.match(await read('#touch-note'),/missing link/);
  assert.deepEqual(issues,[]);
  console.log('Pass · live motion, deep links, Genesis hand-offs, essay to formulas and back, agent prompts, script-free sources');
} finally {
  if(browser)await browser.close();
  await server.close();
}

// Reproducible social image using the actual instrument, type and palette.
async function cover(page, file) {
  await page.setViewport({width:1200,height:630,deviceScaleFactor:1});
  await page.emulateMediaFeatures([
    {name:'prefers-reduced-motion',value:'reduce'},
    {name:'prefers-color-scheme',value:'light'},
  ]);
  await page.goto(essay);
  await page.waitForSelector('.touch-ready #whole-ring',{visible:true});
  await page.addStyleTag({content:`
    main{padding:0}
    .mast,main>:not(.lead,#touch),#touch>:not(.paired){display:none}
    .lead{margin:0 auto;padding-top:33px}
    .lead .kicker{font-size:17px;letter-spacing:.18em}
    h1{margin:24px auto 0;font-size:96px}
    .lead p:last-child{font-size:25px;line-height:1.25}
    #touch{margin:13px auto 0;padding:0;max-width:100%}
    .rings{max-width:770px;gap:76px}
    .rings .station h3{font-size:31px;margin-top:0}
  `});
  await page.evaluate(async()=>{
    document.documentElement.dataset.theme='light';
    document.querySelector('.lead .kicker').textContent='Coherence Lattice   ·   An interactive essay';
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
  assert.ok(await page.$eval('#touch .rings',el=>el.getBoundingClientRect().bottom<=612));
  await page.screenshot({path:file,clip:{x:0,y:0,width:1200,height:630}});
}
