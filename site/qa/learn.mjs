// Run after building. Start at the same overview as the reported map swap,
// follow the wave link and walk the entire introduction in both directions.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {launchBrowser} from './lib/browser.mjs';
import {startServer} from './lib/server.mjs';

const server=await startServer(fileURLToPath(new URL('../dist/',import.meta.url)));
const {browser}=await launchBrowser();
const errors=[];
const check=async(width,height,theme)=>{
  const page=await browser.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url());});
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.setViewport({width,height});
  await page.evaluateOnNewDocument(t=>{
    localStorage.setItem('coh-theme',t);
    // Check the two sine voices without routing sound to the device.
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(to,...args) {
      return to instanceof AudioDestinationNode ? to : connect.call(this,to,...args);
    };
    const start=OscillatorNode.prototype.start;
    window.voices=[];
    OscillatorNode.prototype.start=function(...args) {
      window.voices.push(this.type);
      return start.apply(this,args);
    };
  },theme);
  const checkFit=async()=>{
    await page.evaluate(()=>document.fonts.ready);
    assert.deepEqual(errors,[]);
    assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),theme);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
  };
  const visit=async route=>{await page.goto(server.baseUrl+route);await checkFit();};
  const follow=async selector=>{
    const target=await page.$eval(selector,a=>a.pathname);
    await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.click(selector)]);
    assert.equal(new URL(page.url()).pathname,target);
    await checkFit();
  };
  const expanded=()=>page.$eval('.sidebar-toggle',b=>b.ariaExpanded==='true');
  const show=async()=>{
    if(!await expanded()) await page.click('.sidebar-toggle');
    await page.waitForFunction(()=>{
      const r=document.querySelector('#site-sidebar').getBoundingClientRect();
      return r.left>=-1 && r.right<=innerWidth+1;
    });
    const current=await page.$$eval('.sidebar-tree a[aria-current="page"]',links=>links.map(a=>{
      const r=a.getBoundingClientRect();
      const pane=a.closest('.sidebar-body').getBoundingClientRect();
      const bar=document.querySelector('.study-map-switch')?.getBoundingClientRect();
      const top=Math.max(0,pane.top,bar?.bottom||0);
      return {url:a.pathname,visible:!!r.height&&r.top>=top-1&&r.bottom<=Math.min(pane.bottom,innerHeight)+1};
    }));
    assert.deepEqual(current,[{url:new URL(page.url()).pathname,visible:true}],page.url());
  };
  const hide=async()=>{
    if(!await expanded()) return;
    if (await page.evaluate(()=>document.body.dataset.navOpen==='true')) {
      await page.keyboard.press('Escape');
      assert.ok(await page.$eval('.sidebar-toggle',b=>document.activeElement===b));
    }
  };
  const checkPrimary=async label=>{
    for (const nav of ['.topbar-nav','.sidebar-primary-links']) {
      assert.deepEqual(await page.$$eval(nav+' a[aria-current]',links=>links.map(a=>a.textContent.trim())),[label]);
    }
  };
  const navText=()=>page.$$eval('.learn-index section:first-of-type a .nav-title',items=>items.map(a=>a.textContent));
  const active=()=>page.$eval('.learn-index a[aria-current] .nav-title',a=>a.textContent);
  await visit('/journeys/nature/');
  await show();
  const menu=await navText();
  assert.equal(menu.length,5);
  await follow('.learn-index section:first-of-type a:nth-of-type(4)');
  await show();
  assert.deepEqual(await navText(),menu);
  assert.equal(await active(),menu[3]);
  await follow('.learn-index > a');
  await follow('.trail-stop');
  for (const [i,title] of menu.entries()) {
    assert.equal(await active(),title);
    assert.equal(await page.$eval('h1',h=>h.textContent),title);
    await show(); await hide();
    const steps=await page.$$eval('.light-steps li',ls=>ls.length);
    assert.equal(await page.$eval('#light-play',b=>b.dataset.state),'replay');
    const snapshot=()=>page.$eval('.light-story canvas',c=>{
      const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height);
      const words=new Uint32Array(pixels.data.buffer);
      let hash=2166136261;
      for (const rgba of words) hash=Math.imul(hash^rgba,16777619);
      return hash;
    });
    const seek=async value=>page.$eval('#light-seek',(slider,v)=>{
      slider.value=v;
      slider.dispatchEvent(new Event('input',{bubbles:true}));
    },value);
    for(let step=1;step<=steps;step++) {
      await checkFit();
      assert.equal(await page.$eval('.light-story',s=>Number(s.dataset.step)),step);
      assert.equal(await page.$$eval('.light-steps li:not([hidden])',l=>l.length),1);
      if(i!==4 || step!==2) { // During the quiet wait the hands deliberately stay still.
        const end=await snapshot();
        await seek(22);
        assert.notEqual(await snapshot(),end,`static picture at ${title} ${step}`);
        await seek(100);
        assert.equal(await snapshot(),end);
      }
      if(step===1) {
        await page.click('#light-play');
        await page.waitForFunction(()=>+document.getElementById('light-seek').value>0);
        await page.click('#light-play');
        assert.equal(await page.$eval('#light-play',b=>b.dataset.state),'play');
        if (i===0) {
          await page.click('#light-listen');
          assert.deepEqual(await page.evaluate(()=>window.voices),['sine','sine']);
          await page.click('#light-listen');
        }
      }
      if (step<steps) await page.click('#light-next');
    }
    if(i===2) {
      await page.click('#light-right');
      assert.match(await page.$eval('.light-verdict',p=>p.textContent),/other picture/);
      await page.click('#light-left');
      assert.match(await page.$eval('.light-verdict',p=>p.textContent),/Blue leads/);
    }
    if(i===3 || i===4) {
      const options=i===3 ? ['4','8','11'] : ['keep','swap','match','wait'];
      const stills=new Set();
      for(const option of options) {
        const selector='#light-option-'+option;
        await page.click(selector);
        assert.equal(await page.$$eval('.light-choices [aria-pressed=true]',els=>els.length),1);
        assert.equal(await page.$eval(selector,b=>b.ariaPressed),'true');
        stills.add(await snapshot());
        await checkFit();
      }
      assert.equal(stills.size,options.length);
    }
    await page.click('#light-back');
    assert.equal(await page.$eval('.light-story',s=>Number(s.dataset.step)),steps-1);
    await page.click('#light-next');
    await page.click('#light-next');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'light-result');
    await page.click('.light-maths > summary');
    const keys=await page.$$eval('.light-maths .eq-symbol',els=>[...new Set(els.map(el=>el.dataset.symbol))]);
    assert.ok(keys.length>1);
    for(const key of keys) {
      await page.click(`.light-maths .eq-symbol[data-symbol="${key}"]`);
      const explanation=await page.$eval('.light-maths .eq-detail',d=>d.textContent);
      assert.match(explanation,/pronounced/);
      assert.doesNotMatch(explanation,/undefined/);
    }
    const teaching=await page.$eval('.study-reflection',s=>s.dataset.file);
    assert.equal(await page.evaluate(url=>fetch(url).then(r=>r.json()).then(g=>g.title),teaching),title);
    if(i<4) await follow('.nav-links .next');
  }
  await follow('.light-finish a');
  assert.equal(new URL(page.url()).hash,'#journeys');

  // Existing links into the optional workshops must still open on the figure.
  for (const [figure,lab] of [['wordorder','sentence'],['procrustes','maps']]) {
    await visit('/learn/03-transformers-and-meaning.html#fig-learn-'+figure);
    assert.equal(await page.$eval('#'+lab,d=>d.open),true);
    await page.waitForFunction(()=>document.querySelector(':target').getBoundingClientRect().top<innerHeight);
  }

  // The chapter is shared by Learn and Research. Direct readers keep
  // the local Research guide, students keep their learning map.
  const shared='/manifold/01-platonic-rotation.html';
  await visit('/journeys/mind/');
  await follow(`.pj-list a[href*="${shared}"]`);
  assert.equal(new URL(page.url()).searchParams.get('guide'),'learn');
  await show();
  assert.equal(await active(),'The Platonic rotation');
  await hide();
  await follow('.nav-links .next');
  assert.equal(new URL(page.url()).searchParams.get('guide'),'learn');
  await visit(shared);
  await show();
  await checkPrimary('Research');
  const toggle='.study-map-switch button';
  assert.equal(await page.$eval(toggle+':last-child',b=>b.ariaPressed),'true');
  await page.click(toggle+':first-child');
  await show();
  await checkPrimary('Learn');
  assert.equal(await active(),'The Platonic rotation');
  await page.click(toggle+':last-child');
  await show();
  await checkPrimary('Research');
  assert.equal(new URL(page.url()).search,'');
  await visit('/lean/primer.html?guide=learn');
  await show();
  assert.equal(await active(),'Proof structure');
  await checkPrimary('Learn');
  await hide();
  await checkFit();
  // A deep chapter can sit well below the first screen of either map.
  // Verify every shared destination, including the return trip to Learn.
  const crossListed=await page.$$eval('.learn-index [data-course-page]',ls=>ls.map(a=>a.pathname+a.search));
  assert.ok(crossListed.length);
  for (const href of crossListed) {
    await visit(href);
    await show();
    await checkPrimary('Learn');
    const section=await page.$eval(toggle+':last-child',b=>b.textContent.trim());
    const scrollY=await page.evaluate(()=>window.scrollY);
    for (const [where,label] of [['last',section],['first','Learn']]) {
      await page.click(toggle+':'+where+'-child');
      await show();
      await checkPrimary(label);
      assert.equal(await page.evaluate(()=>window.scrollY),scrollY,href);
    }
  }
  console.log(`Learn and ${crossListed.length} shared chapters passed at ${width} × ${height} (${theme}).`);
  await page.close();
};
try {
  await check(375,812,'dark');
  await check(1366,850,'light');
} finally {
  await browser.close();
  await server.close();
}
