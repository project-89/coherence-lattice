// Run npm run build, then npm run qa:mind. Pass -- --cover to regenerate
// the share card from the local interactive illustration.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {launchBrowser} from './lib/browser.mjs';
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
    await page.waitForSelector('.instruments-ready #switchboard:not([hidden])');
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
      await click('#restore');
      assert.equal(await read('#decoy-count'),'0 / 220');
    }
    await page.evaluate(()=>document.querySelectorAll('details').forEach(el=>el.open=true));
    await fits('All notes open '+width);
    console.log('Pass · motion controls, keyboard, reduced motion, layout, sleep table and recount',width);
  }

  await motion('no-preference');
  await page.goto(essay);
  await settled();
  for(const sel of ['#nudge','#journey']){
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
  await page.goto(paper+'read/');
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.$$eval('.paper-reader h1',els=>els.length),1);
  await fits('Manuscript');
  await page.setJavaScriptEnabled(false);
  await page.goto(essay);
  assert.ok(await page.$('#sources a[href*="/read/"]'));
  assert.match(await read('#essay'),/220/);
  assert.equal(await page.$eval('#switchboard',el=>el.hidden),true);
  assert.deepEqual(issues,[]);
  console.log('Pass · live motion, essay to formula to globe by touch and keyboard, agent prompts, script-free sources');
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
  await page.waitForSelector('.instruments-ready #nudge canvas',{visible:true});
  await page.addStyleTag({content:`
    main{padding:0}
    .mast,.lead p:last-child,main>article,#recount,#journey,
    #nudge>:not(.paired),.station>span{display:none}
    .lead{margin:0 auto;padding-top:35px}
    .lead .kicker{font-size:18px;letter-spacing:.19em}
    h1{margin:25px auto 0;font-size:102px}
    .clouds{max-width:934px;gap:54px}
    #nudge{margin:9px auto 0;padding:0;max-width:100%}
  `});
  await page.evaluate(async()=>{
    document.documentElement.dataset.theme='light';
    document.querySelector('.lead .kicker').textContent='Coherence Lattice   ·   An interactive essay';
    document.querySelector('#nudge [data-play]').click();
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
  await page.screenshot({path:file,clip:{x:0,y:0,width:1200,height:630}});
}
