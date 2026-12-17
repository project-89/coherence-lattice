/**
 * Integration tests drive only public controls and exported artifacts.
 * Run after a site build (npm run qa:genesis). --offline exercises the
 * self-contained file in an unzipped folder with Chromium networking off.
 */
import {unpackCard} from '../src/js/genesis/postcard.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {unzipSync} from 'fflate';
import {launchBrowser,sleep} from './lib/browser.mjs';
import {startServer} from './lib/server.mjs';

const fileOnly=process.argv.includes('--offline');
const webOnly=process.argv.includes('--web');
const dist=resolve('dist');
const guide=JSON.parse(readFileSync(join(dist,'data/genesis.json')));
const errors=[];
const {browser}=await launchBrowser();
const mobile={width:390,height:844};
const desktop={width:1330,height:855};
const tiny={width:320,height:568};
const tmp=mkdtempSync(join(tmpdir(),'genesis-test-'));
let server;
const url=path=>server.baseUrl+path;
const command=id=>'[data-cmd="'+id+'"]';
const byPanel=id=>'.tools [data-panel="'+id+'"]';
const tab=id=>'#tabs [data-panel="'+id+'"]';
const matched='#stage.split.matched';
const check=()=>assert.deepEqual(errors,[]);
const inspect=(page,sel)=>page.$eval(sel,e=>e.textContent);
const click=async(page,sel)=>{
  await page.waitForSelector(sel,{visible:true});
  await page.$eval(sel,e=>e.click());
};
async function visible(page,sel) {
  return page.$eval(sel,e=>{
    const b=e.getBoundingClientRect();
    return b.width>0&&b.height>0&&b.left>=-1&&b.bottom<=innerHeight+1&&b.right<=innerWidth+1;
  });
}
async function loaded(page){
  await page.waitForSelector('#stage .field canvas');
  await page.waitForFunction(()=>document.querySelector('#load').hidden);
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(null)))));
  check();
}
async function setup(offline,viewport=desktop,soft=false){
  const p=await browser.newPage();
  p.setDefaultTimeout(12500);
  if(offline)await p.setOfflineMode(true);
  await p.setViewport(viewport);
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,360));});
  p.on('request',req=>{
    if(req.url().startsWith('http')&&(offline||!req.url().startsWith(server.baseUrl)))errors.push('External request '+req.url());
  });
  p.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url().slice(0,180));});
  await p.evaluateOnNewDocument(soft=>{
    if(soft){
      const context=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...rest){
        return type.includes('webgl')?null:context.call(this,type,...rest);
      };
    }
    // Read the exact downloadable bytes without opening a system save dialog.
    window.saved={};
    const buffers=new Map();
    const create=URL.createObjectURL.bind(URL);
    URL.createObjectURL=x=>{const url=create(x);buffers.set(url,x);return url;};
    const go=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){
      if(!this.download||!buffers.has(this.href))return go.call(this);
      const name=this.download,blob=buffers.get(this.href);
      if(name.endsWith('.png'))window.saved[name]=blob.size;
      else if(name.endsWith('.webp')){
        const reader=new FileReader();
        reader.onload=()=>{window.saved[name]=reader.result.split(',')[1];};
        reader.readAsDataURL(blob);
      }
      else blob.text().then(text=>{window.saved[name]=text;});
    };
  },soft);
  return p;
}
async function saved(page,name){
  await page.waitForFunction(k=>k in window.saved,{},name);
  return page.evaluate(k=>window.saved[k],name);
}
async function method(p,id){
  const ins=guide.experiments[id];
  await click(p,byPanel('method'));
  await p.waitForSelector('#panel-body .premise');
  const count=await p.$$eval('[data-eq]',x=>x.length);
  assert.equal(count,ins.science.equations.length,id+' equations');
  const terms=await p.evaluate(()=>{
    const scope=[...document.querySelectorAll('[data-eq]')];
    let n=0;
    for(const e of scope){
      const keys=e.querySelectorAll('.katex-html [data-symbol]');
      if(!keys.length)throw Error('Unbound equation on '+document.title);
      for(const key of keys) {
        key.click();
        if(!e.querySelector('.explain-term').textContent.includes(key.title.split(' · ')[0]))throw Error('Wrong term '+key.title);
        n++;
      }
      if(!e.querySelector('.accessible-terms button'))throw Error('Missing term keyboard controls.');
    }
    return n;
  });
  await click(p,tab('proofs'));
  if(ins.science.proofs?.length)await p.waitForSelector('#proof-stack .lemma pre');
  assert.equal((await p.$$('#proof-stack .lemma')).length,ins.science.proofs?.length??0,id);
  await click(p,command('closePanel'));
  return terms;
}
async function sweep(p){
  await click(p,byPanel('learn'));
  await click(p,tab('lab'));
  await click(p,command('sweep'));
  await p.waitForFunction(()=>document.querySelector('#work-note').textContent.startsWith('Recomputed')||!document.querySelector('#work-note').textContent.includes('Replaying'));
  const note=await inspect(p,'#work-note');
  assert.match(note,/Recomputed/,note);
  await p.waitForSelector('#sweep-result .bar');
  await click(p,command('spec'));
  const job=JSON.parse(await saved(p,'witness-sweep.json'));
  assert.equal(job.fingerprint,guide.fingerprint);
  assert.equal(job.rows.length,2);
  assert.equal(job.rows[1].phase,0);
  assert.ok(job.rows[0].phase>0);
  assert.equal(job.side,'B');
  const path=join(tmp,'sweep.json');
  writeFileSync(path,JSON.stringify(job));
  // Across engines tiny rounding differences are allowed for a direct replay.
  for(const row of job.rows){
    const end=JSON.parse(execFileSync(process.execPath,['scripts/genesis_run.mjs','run','witness','--set','erase='+row.setting,'--tick','120']));
    assert.ok(Math.abs(row.phase-end.trial.readings.phase)<1e-11);
  }
  await p.$eval('#end',el=>{el.value='91';el.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await p.$('#sweep-result .bar'),null);
  await click(p,command('closePanel'));
}
async function offline(){
  const buf=readFileSync(join(dist,'downloads/Genesis.zip'));
  const digest=readFileSync(join(dist,'downloads/Genesis.zip.sha256'),'utf8').split(' ')[0];
  assert.equal(createHash('sha256').update(buf).digest('hex'),digest);
  const root=join(tmp,'Genesis');
  for(const [file,bytes] of Object.entries(unzipSync(buf))){
    assert.ok(file.startsWith('Genesis/')&&!file.includes('..'));
    const path=join(tmp,file);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,bytes);
  }
  execFileSync(process.execPath,['scripts/genesis_check.mjs'],{cwd:root});
  const p=await setup(true);
  const base=pathToFileURL(join(root,'Genesis.html')).href;
  await frameHandoff(p,pathToFileURL(join(root,'Film.html')).href);
  await p.goto(base);await loaded(p);
  for(const name of ['Film.html','Vision.html']){
    await click(p,'.sidebar-toggle');
    const files=await p.$$eval('#site-sidebar a:not([data-web])',links=>links.map(a=>a.getAttribute('href')).sort());
    assert.deepEqual(files,['Film.html','Genesis.html','Vision.html']);
    await Promise.all([p.waitForNavigation(),p.click('#site-sidebar a[href="'+name+'"]')]);
    assert.equal(p.url(),pathToFileURL(join(root,name)).href);
  }
  await p.$$eval('figure img',imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode();})));
  const plates=Object.keys(JSON.parse(readFileSync(join(dist,'images/genesis/plates.json'))));
  assert.ok(await p.$$eval('figure img',(list,n)=>list.length===n&&list.every(img=>img.complete&&img.naturalWidth>0),plates.length));
  await Promise.all([p.waitForNavigation(),p.click('#plate-exchange a')]);
  await loaded(p);
  assert.equal(await inspect(p,'#time'),'164 / 600');
  await method(p,'collision');
  await click(p,'.atlas-trigger');
  await p.$$eval('.trip-card img',list=>Promise.all(list.map(el=>el.decode())));
  await click(p,'.station[data-id="exclusion"]');
  await p.waitForFunction(()=>location.hash==='#scene=exclusion');
  await loaded(p);
  assert.equal(await inspect(p,'#chapter'),guide.experiments.exclusion.title);
  await p.goto(base+'?scene=witness&tick=73&pair=1');
  await loaded(p);
  await sweep(p);
  await method(p,'witness');
  await p.goto(base+'#scene=origin&path=first&stop=2');
  await loaded(p);
  await click(p,command('runTrip'));
  await p.waitForSelector('#actions [data-cmd=continue]');
  assert.equal(await inspect(p,'#time'),'t 154');
  await click(p,'#actions [data-cmd=continue]');
  await p.waitForFunction(()=>location.hash.includes('path=first&stop=3'));
  assert.equal(await inspect(p,'#time'),'t 154');
  await p.goto(base+'?scene=compass&tick=25');
  await loaded(p);
  await compass(p);
  await click(p,byPanel('learn'));
  await click(p,'.further a[href*="scene=bond-clock"]');
  await p.waitForFunction(()=>document.title.includes('One clock, one bond'));
  assert.ok(p.url().startsWith(base+'#scene=bond-clock'));
  await p.goto(base+'?scene=molecule&pair=1&tick=149');
  await loaded(p);
  await postcard(p,root);
  for(const id of ['soup','microscope','frontier','bond-clock','afterglow','simplices','return','tissue','reactions','atoms','decoys']){
    await p.goto(base+'?scene='+id+'&tick=1');
    await loaded(p);
    assert.ok((await p.title()).includes(guide.experiments[id].title),id);
  }
  await p.close();
  console.log('Genesis file edition runs offline, including equations, proofs, controls, archive replay, worker + CLI.');
  check();
}

try{
  if(!webOnly)await offline();
  if(!fileOnly){
    server=await startServer(dist);
    await application();
  }
} catch(error){
  if(errors.length)console.error(errors.slice(0,6));
  throw error;
} finally {
  await browser.close();
  if(server)await server.close();
  rmSync(tmp,{recursive:true,force:true});
}

async function openScene(page,id,query=''){
  await page.goto(url('/genesis/?scene='+id+query));
  await loaded(page);
  assert.ok((await page.title()).includes(guide.experiments[id].title),'Unexpected fallback on '+id);
}
async function fieldCheck(p,id,split=false){
  const status=await p.evaluate(()=>{
    const screen=document.documentElement;
    const vp=innerHeight;
    const field=[...document.querySelectorAll('#stage canvas')].map(c=>{
      const box=c.getBoundingClientRect();
      const badge=c.parentElement.querySelector('.badge');
      return [Math.round(box.width),Math.round(box.height),Math.round(box.bottom),badge?badge.scrollWidth-badge.clientWidth:0];
    });
    const errors=[...document.querySelectorAll('#play,#timeline,.skybar button,.tools button')].filter(e=>{
      if(!e.offsetWidth)return false;
      const b=e.getBoundingClientRect();return b.left<-.5||b.right>innerWidth+.5||b.bottom>vp+1;
    }).map(e=>e.getAttribute('title')||e.id||e.textContent);
    return {field,overflow:screen.scrollWidth-innerWidth,errors};
  });
  assert.equal(status.field.length,split?2:1,id);
  assert.ok(status.overflow<=1,id+' viewport '+status.overflow);
  assert.deepEqual(status.errors,[],id+' hidden tools');
  for(const [w,h,b,padding] of status.field){
    assert.ok(w>=280&&h>=100&&b<=p.viewport().height+1,id+' '+JSON.stringify(status));
    assert.ok(padding<2,id+' clipped badge '+padding);
  }
  check();
}
async function notebook(p,id) {
  await click(p,'.skybar '+command('notebook'));
  await p.waitForSelector('#note-text');
  await p.type('#note-text','An exact private prediction');
  await click(p,command('export'));
  const row=JSON.parse(await saved(p,id+'.json'));
  assert.equal(row.notes,'An exact private prediction');
  assert.equal(row.fingerprint,guide.fingerprint);
  await click(p,command('share'));
  await p.waitForSelector('#share-result input');
  const href=await p.$eval('#share-result input',el=>el.value);
  const replay=JSON.parse(Buffer.from(href.split('#trial=')[1],'base64url'));
  assert.equal(replay.notes,'');
  assert.ok(!replay.parent&&!replay.key);
  assert.equal(replay.fingerprint,guide.fingerprint);
  assert.deepEqual(replay.trial,row.trial);
  assert.deepEqual(replay.reference,row.reference);
  await click(p,command('save'));
  await p.waitForFunction(()=>document.querySelector('#share-result')?.textContent.includes('Saved'));
  await click(p,command('dismiss'));
  await p.goto(href);
  await loaded(p);
  await p.reload();
  await loaded(p);
  assert.equal(p.url(),href);
  assert.equal(await p.$eval('#timeline',e=>+e.value),row.trial.cursor);
  assert.ok(await p.$(matched));
  await click(p,'.skybar '+command('notebook'));
  assert.ok((await inspect(p,'.book-row')).includes('private prediction'));
  await click(p,command('image'));
  assert.ok((await saved(p,id+'-'+row.trial.cursor+'.png'))>1200);
  await click(p,command('dismiss'));
  return row;
}
async function workflow(){
  const p=await setup(false);
  await p.goto(url('/genesis/'));
  await loaded(p);
  await fieldCheck(p,'first light');
  assert.equal(await p.$eval('#play',el=>el.title),'Play');
  // Use ordinary mouse input for the first gesture, then keyboard activation.
  await p.click('#actions [data-cmd=beat]');
  await p.waitForFunction(()=>document.querySelector('#question').textContent==='They change each other');
  await p.click('#sound');
  await p.waitForSelector('#sound[aria-pressed=true]');
  await p.click('#sound');
  await p.focus('#primary canvas');
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('Enter');
  await click(p,command('step'));
  await p.waitForFunction(()=>document.querySelector('#timeline').value==='1');
  await click(p,byPanel('readings'));
  assert.equal(await inspect(p,'output[data-value=count]'),'2');
  await click(p,command('closePanel'));
  await openScene(p,'origin','&start=water&tick=42');
  await click(p,command('foldLens'));
  await p.waitForSelector('#stage.instrument canvas');
  await loaded(p);
  assert.equal(await p.$eval('#view-select',e=>e.value),'lens');
  await click(p,command('foldRule'));
  await click(p,byPanel('readings'));
  const lost=async()=>Number((await inspect(p,'output[data-value=lost]')).replaceAll(',',''));
  assert.equal(await lost(),1221);
  await click(p,command('foldRule'));
  assert.equal(await lost(),0);
  await click(p,command('closePanel'));
  const bounds=await (await p.$('#primary canvas')).boundingBox();
  await p.mouse.click(bounds.x+bounds.width/2-bounds.height/2,bounds.y+bounds.height/2);
  await click(p,'#actions [data-id=turnHere]');
  await click(p,command('ocean'));
  await p.waitForSelector('#stage:not(.instrument) canvas');
  assert.equal(await p.$eval('#view-select',e=>e.value),'light');
  assert.equal(await p.$eval('#timeline',e=>e.value),'42');
  await fieldCheck(p,'origin');
  await openScene(p,'origin','&preset=7');
  await click(p,command('checkFuture'));
  await p.waitForSelector('#actions [data-cmd=forecast]');
  assert.match(await inspect(p,'#lead'),/All 1,481 agreed/);
  await click(p,command('foldRule'));
  assert.match(await inspect(p,'#lead'),/1,398 wrong/);
  await p.select('#horizon','3');
  await click(p,command('checkFuture'));
  await p.waitForFunction(()=>document.querySelector('#timeline').value==='5');
  await click(p,byPanel('readings'));
  assert.equal(await inspect(p,'output[data-value=missed]'),'0');
  await click(p,tab('lab'));
  await click(p,command('raw'));
  const csv=await saved(p,'origin-5.csv');
  assert.equal(csv.trim().split('\n').length,4097);
  assert.ok(csv.includes('issued_above'));
  await openScene(p,'origin','&preset=5&tick=84&view=trace');
  await click(p,'.atlas-trigger');
  assert.equal((await p.$$('.catalogue .station')).length,Object.keys(guide.experiments).length);
  await click(p,'#reader '+command('ports'));
  assert.ok(await p.$('button[data-input="pulse"]'));
  await click(p,'button[data-input=garden][data-id=organism]');
  assert.ok((await inspect(p,'#reader-body')).includes('32 ring links'));
  await click(p,command('carry'));
  await p.waitForFunction(()=>location.search==='?scene=organism');
  await loaded(p);
  await click(p,'.skybar '+command('notebook'));
  await click(p,command('export'));
  const transfer=JSON.parse(await saved(p,'organism.json'));
  assert.equal(transfer.trial.carry.family,'garden');
  assert.equal(transfer.trial.carry.ring.length,32);
  assert.equal(transfer.trial.carry.lessons,0);
  assert.ok(transfer.parent&&transfer.parent.tick===84);
  await click(p,command('dismiss'));
  await openScene(p,'witness','&pair=1&tick=73');
  await fieldCheck(p,'witness',true);
  await sweep(p);
  await notebook(p,'witness');
  await openScene(p,'sequence','&tick=110&panel=readings');
  await p.select('#speed','4');
  await p.click('#play');
  await p.waitForFunction(()=>document.querySelector('#play').title==='Replay');
  assert.match(await inspect(p,'output[data-value="contrast"]'),/0\.054439/);
  await click(p,command('closePanel'));
  await openScene(p,'histories','&tick=7');
  await click(p,command('branch'));
  await p.waitForSelector('#c-radius');
  await click(p,command('both'));
  await click(p,'#panel-body .more>summary');
  await p.focus('#c-radius');
  await p.keyboard.press('ArrowRight');
  await click(p,'.skybar '+command('notebook'));
  await click(p,command('export'));
  const both=JSON.parse(await saved(p,'histories.json'));
  for(const r of [both.trial,both.reference]){
    assert.equal(r.events.length,1);
    assert.equal(r.events[0].key,'radius');
  }
  await click(p,command('dismiss'));
  await openScene(p,'fibres','&preset=0&tick=3');
  await click(p,command('branch'));
  await p.waitForSelector('#c-split');
  await p.click('#c-split');
  await p.$eval('#timeline',input=>{input.value='25';input.dispatchEvent(new Event('change'));});
  await p.waitForFunction(()=>document.querySelector('#time').textContent==='t 25');
  await click(p,tab('readings'));
  const disp=await inspect(p,'output[data-value="phase"]');
  const truth=JSON.parse(execFileSync(process.execPath,['scripts/genesis_run.mjs','pair','fibres','--tick','25']));
  const [a,b]=disp.split('/').map(x=>parseFloat(x.trim()));
  assert.ok(a<1e-12&&Math.abs(b-truth.trial.readings.phase)<1e-10,disp);
  await click(p,command('closePanel'));
  await openScene(p,'ranging','&tick=4');
  await click(p,command('branch'));
  await click(p,command('closePanel'));
  await p.$eval('#timeline',input=>{input.max=9999;input.value='9900';input.dispatchEvent(new Event('change'));});
  await click(p,command('cancelLoad'));
  await p.waitForFunction(()=>document.querySelector('#load').hidden);
  await click(p,'.skybar '+command('notebook'));
  await click(p,command('export'));
  const after=JSON.parse(await saved(p,'ranging.json'));
  assert.equal(after.trial.cursor,4);
  assert.equal(after.reference.cursor,4);
  await p.close();
  console.log('Continuous start, audio switch, signal transfer, storage and private notes, share/reload, cancellation, branch edits, end readings and sweeps passed.');
  check();
}

async function compass(p){
  await click(p,byPanel('tune'));
  const box='#out-c-impact';
  await p.waitForSelector(box,{visible:true});
  await p.$eval(box,e=>e.focus());
  await p.$eval(box,e=>e.select());
  await p.keyboard.type('0.988');
  // Editing the number is inert until commit.
  assert.equal(await p.$eval('#timeline',e=>+e.value),25);
  await p.keyboard.press('Enter');
  await p.waitForFunction(()=>document.querySelector('#timeline').value==='0');
  assert.equal(await p.$eval('#c-impact',e=>+e.value),.988);
  await p.$eval(box,e=>{e.value='4';e.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.equal(await p.$eval(box,e=>+e.value),.988);
  await click(p,command('closePanel'));
  await click(p,'.skybar '+command('notebook'));
  await click(p,command('export'));
  const trial=JSON.parse(await saved(p,'compass.json'));
  assert.equal(trial.trial.initial.impact,.988);
  await click(p,command('dismiss'));
  await click(p,'#actions '+command('pair'));
  await p.waitForSelector(matched);
  await loaded(p);
  await p.$eval('#timeline',e=>{e.value='430';e.dispatchEvent(new Event('change',{bubbles:true}));});
  await p.waitForFunction(()=>document.querySelector('#time').textContent==='430 / 600');
  await loaded(p);
  const badges=await p.$$eval('.badge.named',list=>list.map(el=>el.textContent));
  assert.match(badges[0],/Exchange · BC/);
  assert.match(badges[1],/Return · AB/);
  for(const view of ['audit','lantern','flight']){
    await p.select('#view-select',view);
    await fieldCheck(p,'compass',true);
  }
  await click(p,'#compare '+command('unsplit'));
  await p.waitForFunction(()=>!document.querySelector('#stage.split'));
  check();
}

async function rooms(){
  const p=await setup(false);
  await openScene(p,'compass','&tick=25');
  await compass(p);
  let terms=0;
  for(const [id,ins] of Object.entries(guide.experiments)){
    await openScene(p,id,'&tick=2');
    await fieldCheck(p,id);
    terms+=await method(p,id);
    await click(p,byPanel('tune'));
    const n=await p.$$eval('#panel-body [data-knob]',xs=>xs.length);
    assert.equal(n,ins.controls.length,id);
    assert.equal((await p.$$('#panel-body [data-exact]')).length,ins.controls.filter(c=>typeof c.value==='number').length,id);
    const controls=await p.evaluate(()=>Array.from(document.querySelectorAll('[data-knob]'),
      x=>[x.dataset.knob,x.type==='checkbox'?x.checked:x.value]));
    for(const [k,v] of controls)assert.equal(String(ins.start.initial[k]),String(v),id+'/'+k);
    await click(p,'#panel-body [data-cmd=pair]');
    await p.waitForSelector(matched);
    await loaded(p);
    await fieldCheck(p,id,true);
    assert.equal((await p.$$('.field .badge.named')).length,2);
    await click(p,'#compare '+command('unsplit'));
    await p.waitForFunction(()=>!document.querySelector('#stage.split'));
  }
  await p.close();
  console.log(Object.keys(guide.experiments).length+' instruments · '+terms+' clickable symbol occurrences · all proof links and comparison starts checked.');
  check();
}
async function wake(){
  const p=await setup(false);
  const view=()=>p.$eval('#view-select',el=>el.value);
  const button=id=>'#actions [data-cmd="act"][data-id="'+id+'"]';
  const wide={width:2000,height:1014};
  await p.setViewport(wide);
  await openScene(p,'tidepool','&preset=8&tick=1249&view=water');
  const pool=await (await p.$('#primary canvas')).boundingBox();
  const question=await (await p.$('#question')).boundingBox();
  assert.ok(pool.height>wide.height*.66&&pool.x+pool.width<=question.x,'Give the pool space beside the question');
  await click(p,command('branch'));await loaded(p);
  await fieldCheck(p,'two pools with controls',true);
  await click(p,command('closePanel'));await loaded(p);
  await fieldCheck(p,'two pools at full width',true);
  for(const size of [desktop,mobile,tiny]){
    await p.setViewport(size);
    await openScene(p,'tidepool','&tick=165');
    await click(p,button('lift'));await loaded(p);
    assert.equal(await view(),'echo');
    await fieldCheck(p,'water after removal');
    await click(p,button('align'));await loaded(p);
    assert.equal(await view(),'water');
    if(size===tiny)await click(p,button('match'));
    if(size===desktop)await p.click('#primary canvas');
    else await click(p,button('probe'));
    await loaded(p);
    assert.equal(await view(),'probe');
    assert.match(await inspect(p,'#actions'),/Advance once/);
    await click(p,'#actions [data-cmd=beat]');await loaded(p);
    assert.equal(await p.$eval('#timeline',el=>+el.value),166);
    assert.match(await inspect(p,'#lead'),size===tiny?/No difference/:/Only the links/);
    await fieldCheck(p,'quarter turn');
    await click(p,'#actions [data-cmd=beat]');await loaded(p);
    assert.equal(await view(),'tracks');
    await click(p,command('step'));
    await click(p,byPanel('readings'));
    await p.waitForSelector('[data-value=outside]');
    assert.match(await inspect(p,'[data-value=outside]'),/^0\s*rad$/);
    assert.match(await inspect(p,'[data-value=bodies]'),/^1$/);
    await openScene(p,'tidepool','&start=noise&view=vortices&tick=75');
    assert.equal(await p.$(button('lift')),null);
    await fieldCheck(p,'random angles without swimmers');
  }
  await p.close();check();
  console.log('Lift, level, test, null control, reader and no-body starts passed on desktop and two phone sizes.');
}

async function trips(){
  const p=await setup(false);
  let stops=0;
  for(const trip of guide.trips) {
    await openScene(p,'origin','&tick=1');
    await click(p,'.atlas-trigger');
    await click(p,'.trip-card[data-id="'+trip.id+'"]');
    await p.waitForSelector('.trip-map');
    assert.equal((await p.$$('.stops li')).length,trip.stops.length);
    await click(p,'#reader [data-cmd=trip]');
    for(const [j,r] of trip.stops.entries()){
      await p.waitForFunction(u=>location.pathname+location.search===u,{},r.url);
      await loaded(p);
      await p.waitForSelector('#actions [data-cmd=runTrip]',{visible:true});
      assert.equal(await inspect(p,'#lead'),r.ask);
      assert.equal(await inspect(p,'#question'),r.title);
      assert.equal(await p.$eval('#timeline',el=>+el.value),r.from);
      const last=j===trip.stops.length-1;
      const action='#actions '+command(last?'finish':'continue');
      await click(p,'#actions '+command('runTrip'));
      await p.waitForSelector(action,{visible:true,timeout:60000});
      await loaded(p);
      assert.equal(await p.$eval('#timeline',el=>+el.value),r.to);
      const reading=await inspect(p,'#lead');
      assert.ok(reading!==r.ask&&!/NaN|undefined|Infinity/.test(reading),trip.id+': '+reading);
      assert.ok(await visible(p,action));
      await fieldCheck(p,r.scene,!!r.recipe.reference);
      if(last){
        await click(p,action);await click(p,'#reader [data-cmd=free]');
        assert.equal(await p.$('.theatre.guided'),null);
      } else await click(p,action);
      stops++;
    }
  }
  // Test full-rate animation separately from instant reduced-motion checks.
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
  await p.goto(url('/genesis/?path=first&stop=1'));
  await loaded(p);
  await p.click('#actions [data-cmd=runTrip]');
  await p.waitForSelector('#actions [data-cmd=continue]');
  assert.equal(await inspect(p,'#time'),'t 52');
  await p.click('#actions [data-cmd=continue]');
  await p.waitForFunction(()=>location.search.includes('stop=2'));
  await p.click('#actions [data-cmd=runTrip]');
  await p.waitForSelector('#actions [data-cmd=continue]');
  assert.equal(await inspect(p,'#time'),'t 154');
  await p.click('#primary canvas');
  await p.waitForFunction(()=>!document.querySelector('.theatre.guided'));
  assert.ok(!p.url().includes('path='));
  await p.close();
  console.log(guide.trips.length+' field trips · '+stops+' live stops, animated handoff and free intervention passed.');
  check();
}
async function phones(){
  const p=await setup(false,tiny,true);
  for(const size of [tiny,mobile]){
    await p.setViewport(size);
    const ids=size===tiny?['origin','soup','molecule','frontier','collision','microscope','exclusion','healing','response','organism','decoys','horizon']:Object.keys(guide.experiments);
    for(const id of ids){
      await openScene(p,id,'&pair=1&tick=3');
      await fieldCheck(p,id,true);
      await click(p,command('step'));
      await p.waitForFunction(()=>document.querySelector('#timeline').value==='4');
      await p.click('#compare '+command('unsplit'));
      await p.waitForFunction(()=>!document.querySelector('#stage.split'));
      await fieldCheck(p,id);
    }
  }
  await openScene(p,'collision','&preset=2&tick=25');
  await p.click('#actions [data-cmd=pair]');
  await p.waitForSelector(matched);
  await click(p,byPanel('method'));
  assert.ok(await visible(p,'[data-cmd=closePanel]'));
  await p.click(command('closePanel'));
  await click(p,'.atlas-trigger');
  assert.ok(await visible(p,'[data-cmd=dismiss]'));
  await p.click(command('dismiss'));
  await openScene(p,'origin','&preset=5&tick=85');
  await p.click(command('branch'));
  await p.waitForSelector('#stage.split');
  assert.equal(await p.$eval('#panel',e=>e.hidden),true);
  await fieldCheck(p,'mobile manual branch',true);
  for(const size of [tiny,mobile,{width:740,height:360},{width:845,height:397}]){
    await p.setViewport(size);
    for(const [id,query,paired] of [['origin','&preset=6&tick=42',false],['collision','&pair=1&tick=143',true],['collision','&path=matter&stop=6',true],['reactions','&preset=2&tick=6',false]]){
      await openScene(p,id,query);
      await fieldCheck(p,id,paired);
      if(query.includes('path=')){
        assert.ok(await visible(p,'#actions [data-cmd=runTrip]'));
        await click(p,'#actions [data-cmd=runTrip]');
        await p.waitForSelector('#actions [data-cmd=continue]');
        assert.ok(await visible(p,'#actions [data-cmd=continue]'));
      }
    }
  }
  await p.close();
  console.log('Portrait layouts and paired controls passed with WebGL disabled.');
  check();
}
async function application(){
  if(!process.argv.includes('--only')||process.argv.includes('film')){
    const player=await setup(false);
    await frameHandoff(player,url('/genesis/film/'));
    await player.close();
  }
  if(!process.argv.includes('--only')||process.argv.includes('wake'))await wake();
  if(!process.argv.includes('--only')||process.argv.includes('twist'))await twist();
  if(!process.argv.includes('--only')||process.argv.includes('discoveries'))await discoveries();
  if(!process.argv.includes('--only')||process.argv.includes('workflow'))await workflow();
  if(!process.argv.includes('--only')||process.argv.includes('rooms'))await rooms();
  if(!process.argv.includes('--only')||process.argv.includes('trips'))await trips();
  if(!process.argv.includes('--only')||process.argv.includes('phones'))await phones();
}


async function postcard(p,cwd) {
  const filename='molecule-142-149.webp';
  const src=join(tmp,filename);
  await click(p,'.skybar '+command('notebook'));
  await p.type('#note-title','A private title');
  await p.type('#note-text','Our private notes');
  await click(p,'.card-options summary');
  const change=(name,val)=>p.$eval('#card-'+name,(el,v)=>{el.value=v;},val);
  await change('from',205);
  await click(p,command('postcard'));
  await p.waitForFunction(()=>document.querySelector('#card-progress').textContent.includes('increasing'));
  await change('from',142);
  await change('frames',5);
  await click(p,command('postcard'));
  const base64=await saved(p,filename);
  const bytes=Buffer.from(base64,'base64');
  const {ticks,recipe}=unpackCard(bytes);
  assert.deepEqual(ticks,[142,144,146,147,149]);
  assert.equal(recipe.pair,'molecule');
  assert.equal(recipe.reference.initial.impact,.8);
  assert.equal(recipe.trial.initial.impact,1);
  assert.equal(recipe.fingerprint,guide.fingerprint);
  assert.equal(recipe.reference.cursor,142);
  assert.equal(recipe.trial.cursor,142);
  assert.ok(!recipe.key&&!recipe.parent&&!recipe.title&&!recipe.notes&&!recipe.transfer);
  assert.ok(!bytes.includes('private'));
  assert.equal(await p.$eval('#timeline',e=>+e.value),149);
  assert.equal(await p.$eval('#note-text',e=>e.value),'Our private notes');
  writeFileSync(src,bytes);
  const result=JSON.parse(execFileSync(process.execPath,['scripts/genesis_run.mjs','replay',src],{cwd}));
  assert.equal(result.reference.tick,149);
  assert.equal(result.trial.tick,149);
  assert.equal(result.trial.params.impact,1);
  assert.equal(result.reference.params.impact,.8);
  const frames=await p.evaluate(async name=>{
    const data=Uint8Array.from(atob(saved[name]),c=>c.charCodeAt(0));
    const decoder=new ImageDecoder({type:'image/webp',data});
    await decoder.tracks.ready;
    const count=decoder.tracks.selectedTrack.frameCount;
    const c=document.createElement('canvas');
    c.width=960;c.height=540;
    const ctx=c.getContext('2d');
    const pictures=[];
    for(const idx of [0,count-1]){
      const {image}=await decoder.decode({frameIndex:idx});
      ctx.drawImage(image,0,0);image.close();
      pictures.push(ctx.getImageData(0,0,960,460).data);
    }
    decoder.close();
    const lit=arr=>arr.filter((n,i)=>i%4===1&&n>70).length;
    return [count,lit(pictures[0]),lit(pictures[1]),
      pictures[1].filter((x,i)=>Math.abs(x-pictures[0][i])>25).length];
  },filename);
  assert.equal(frames[0],5);
  assert.ok(frames.slice(1).every(x=>x>200),frames);
  await (await p.$('#import-trial')).uploadFile(src);
  await p.waitForFunction(()=>document.querySelector('#timeline').value==='142');
  await loaded(p);
  assert.ok(await p.$(matched));
  await click(p,'.skybar '+command('notebook'));
  await click(p,'.card-options summary');
  await click(p,command('postcard'));
  await click(p,command('cancelCard'));
  await p.waitForFunction(()=>document.querySelector('#card-progress').textContent.includes('cancelled'));
  await click(p,command('dismiss'));
  check();
}

async function twist(){
  for(const soft of [true,false]){
    const p=await setup(false,soft?tiny:desktop,soft);
    await openScene(p,'soup','&tick=175');
    assert.match(await inspect(p,'#lead'),/once/);
    await click(p,'#actions [data-id=pool]');
    assert.match(await inspect(p,'#lead'),/383.*712/);
    const change=async view=>{
      await p.select('#view-select',view);
      await loaded(p);
      await fieldCheck(p,'soup');
    };
    for(const name of ['threads','core','section','vortices','cohorts'])await change(name);
    const menu=i=>'#actions [data-address="'+i+'"]';
    for(const k of [menu(0),menu(1),command('rerunField')])assert.ok(await visible(p,k),k);
    await p.select(menu(0),'5');await p.select(menu(1),'25');
    assert.match(await inspect(p,'#lead'),/open.*seed 25/);
    assert.equal(await p.$(command('rerunField')),null);
    await p.select(menu(0),'0');await p.select(menu(1),'5');
    assert.match(await inspect(p,'#lead'),/seed 5\. No passing/);
    await click(p,command('rerunField'));
    await loaded(p);
    assert.equal(await p.$eval('#view-select',x=>x.value),'threads');
    assert.equal(await inspect(p,'#time'),'0 / 175');
    await change('resolution');
    assert.match(await inspect(p,'#lead'),/^After cooling 5/);
    await p.select(menu(0),'2');
    assert.match(await inspect(p,'#lead'),/^Direct 2/);
    for(const k of [menu(0),command('rerunField'),command('rerunBase')])assert.ok(await visible(p,k),k);
    await click(p,command('rerunField'));
    await click(p,byPanel('tune'));
    assert.ok(await p.$eval('[data-knob=half]',x=>x.checked));
    assert.equal(await p.$eval('[data-knob=start]',x=>x.value),'2');
    await p.close();
    check();
  }
  console.log('Topology · live fold, both renderers, both archive selectors, exact start replay and step halving passed.');
}
async function discoveries(){
  const p=await setup(false);
  await openScene(p,'exclusion','&run=Li24live&view=settling&play=0');
  const jump=async(t,text)=>{
    await click(p,'#actions [data-cmd=beat]');
    await p.waitForFunction(t=>Number(document.querySelector('#timeline').value)===t,{},t);
    await loaded(p);
    assert.match(await inspect(p,'#lead'),text);
  };
  await jump(132,/968 times/);
  await jump(192,/161 accepted/);
  await jump(132,/968 times/);
  await click(p,byPanel('readings'));
  assert.equal(await inspect(p,'output[data-value=step]'),'70');
  await openScene(p,'molecule','&pair=1&tick=149');
  await postcard(p);
  await openScene(p,'bond-clock','&tick=0');
  await click(p,byPanel('readings'));
  const value=k=>inspect(p,'[data-value="'+k+'"]');
  const before=await value('midpoint'),energy=await value('energy');
  await click(p,'#actions [data-id=mirror]');
  assert.equal(await value('midpoint'),before);
  assert.notEqual(await value('energy'),energy);
  await openScene(p,'frontier','&preset=1');
  await click(p,'#actions '+command('beat'));
  await p.waitForFunction(()=>document.querySelector('#timeline').value==='1');
  assert.match(await inspect(p,'#lead'),/0\.040.*0\.000/);
  await click(p,byPanel('method'));
  await click(p,tab('proofs'));
  const cell='#proof-stack .lemma[open] ';
  await click(p,cell+'[data-mark=claim]');
  assert.ok(await p.$(cell+'[data-mark=claim][aria-pressed=true]'));
  await openScene(p,'origin','&start=two&panel=method');
  const sheet='.worksheet:has([data-pad=inverse]) ';
  const at=await inspect(p,'#time');
  await click(p,sheet+'summary');
  await click(p,sheet+'button[data-pad=inverse]');
  await click(p,sheet+'button[data-angle="0"]');
  assert.match(await inspect(p,sheet+'.pad-result'),/No finite link/);
  assert.equal(await inspect(p,'#time'),at);
  await openScene(p,'origin','&preset=8');
  for(const t of [48,64,120,168]){
    await click(p,'#actions '+command('watchGarden'));
    await p.waitForFunction(t=>+document.querySelector('#timeline').value===t,{},t);
  }
  await click(p,byPanel('readings'));
  const pressure=await inspect(p,'output[data-value=pressure]');
  assert.match(pressure,/\d/);
  await click(p,command('closePanel'));
  await click(p,'#actions '+command('takeRing'));
  await click(p,'#reader '+command('carry'));
  await p.waitForFunction(()=>location.search==='?scene=organism');
  await loaded(p);
  assert.equal(await inspect(p,'output[data-value=pressure]'),pressure);
  assert.equal(await p.$eval('#timeline',e=>+e.value),0);
  await openScene(p,'collision','&preset=7');
  const rect=await (await p.$('#primary canvas')).boundingBox();
  await p.mouse.click(rect.x+.4*rect.width,rect.y+.5*rect.height);
  await click(p,'#actions '+command('launchPicked'));
  await p.waitForFunction(()=>document.querySelector('#view-select').value==='chamber');
  assert.equal(await p.$eval('#timeline',e=>+e.value),0);
  await p.close();
  console.log('Playable animation, independent frame decode, Lean highlight, scratchpad, pressure handoff and collision map passed.');
  check();
}

async function frameHandoff(p,address){
  const release=JSON.parse(readFileSync(join(dist,'media/genesis/film.json')));
  await p.goto(address);
  await p.waitForSelector('button[data-seek]',{visible:true});
  await p.$eval('#movie',v=>{v.muted=true;v.textTracks[0].mode='showing';v.focus();});
  await p.waitForFunction(()=>{
    const v=document.querySelector('#movie');
    return v.readyState>=1&&v.seekable.length&&v.seekable.end(0)>38&&v.textTracks[0].cues?.length===13;
  });
  assert.equal(await p.$eval('#movie',m=>m.duration),release.duration);
  assert.equal(await p.$$eval('.takes li',list=>list.length),release.cues.length);
  for(const c of release.cues){
    await click(p,'button[data-seek="'+c.start+'"]');
    await p.waitForFunction(([t,label])=>{
      const m=document.querySelector('#movie');
      return m.paused&&!m.seeking&&m.readyState>=2&&Math.abs(m.currentTime-t)<.033&&
        document.querySelector('#current-scene').textContent===label;
    },{},[c.start,c.title]);
    await p.waitForFunction(t=>document.querySelector('#film-tick').textContent==='t '+t,{},c.from);
    assert.equal(await p.$eval('video',m=>m.textTracks[0].activeCues.length),1);
  }
  const time=34.25;
  const c=release.cues.find(x=>time>=x.start&&time<x.end);
  const tick=c.ticks[Math.floor(time*release.fps)-c.firstFrame];
  await p.$eval('#movie',(m,t)=>m.currentTime=t,time);
  await p.waitForFunction(t=>!document.querySelector('video').seeking&&document.querySelector('#film-tick').textContent==='t '+t,{},tick);
  await Promise.all([p.waitForNavigation(),p.click('.enter-scene')]);
  await loaded(p);
  assert.equal(await p.$eval('#timeline',e=>+e.value),tick);
  assert.equal(await p.$eval('#view-select',e=>e.value),c.view);
  assert.ok((await inspect(p,'#chapter')).includes('Estuary'));
  check();
  console.log('All film chapters, subtitles and paused frame → estuary tick '+tick+' passed.');
}
