// Editorial plates. Use the instrument itself to render every pixel.
// Run after npm run build and the QA browser setup. No external requests.
import fs from 'node:fs';
import {join,extname} from 'node:path';
import {launchBrowser} from '../qa/lib/browser.mjs';
const folder='public/images/genesis';
const targets=[
  ['light','origin',22],
  ['sea','origin',105,0,'light',{start:'ocean',size:'512'}],
  ['children','fibres',88,0],
  ['plane','frontier',17,0,'cloth'],
  ['shadow','horizon',66,1],
  ['threads','soup',175,0,'threads'],
  ['exchange','collision',164,2],
  ['electrons','molecule',145,0,'flight'],
  ['hand','bond-clock',2,0,'dial'],
  ['compass','compass',168,0,'lantern'],
  ['swimmers','tidepool',105,undefined,'water'],
  ['estuary','origin',789,4,'estuary'],
  ['turn','sequence',24,undefined,'signal'],
  ['listener','origin',84,5,'light']
];
const {browser}=await launchBrowser();
const gallery={};
try {
  const page=await browser.newPage();
  await page.setViewport({width:1024,height:560});
  await page.setRequestInterception(true);
  page.on('request',r=>{
    const {pathname,hostname}=new URL(r.url());
    if(hostname!=='genesis.local')return r.abort();
    if(pathname==='/')return r.respond({contentType:'text/html',body:'<!doctype html><link rel="stylesheet" href="/styles/genesis.css"><body></body>'});
    const file=join('dist',pathname);
    if(!fs.existsSync(file))return r.respond({status:404});
    return r.respond({body:fs.readFileSync(file),contentType:({'.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.css':'text/css'})[extname(file)]||'application/octet-stream'});
  });
  await page.goto('https://genesis.local/');
  for(const [slug,scene,tick,preset,view,changes] of targets) {
    const q=new URLSearchParams({scene,tick});
    if(preset!=null)q.set('preset',preset);
    if(view)q.set('view',view);
    for(const [k,v] of Object.entries(changes||{}))q.set(k,v);
    const url='/genesis/?'+q;
    const {encoded,keys}=await page.evaluate(async ({scene,tick,preset,changes,view})=>{
      const {ready}=await import('/js/genesis/atlas.js');
      const {Trial}=await import('/js/genesis/engine.js');
      const instrument=await ready(scene);
      await document.fonts.ready;
      const def=instrument.presets?.[preset]||{};
      const tape={initial:{...def.params,...changes},seed:def.seed,events:def.events||[],cursor:tick};
      const trial=new Trial(instrument,tape,{bytes:0});
      const canvas=document.createElement('canvas');
      document.body.append(canvas);
      const surface=(instrument.renderers?.[view||def.view]||instrument.renderer)(canvas);
      surface.draw(trial.state,trial.params,{width:1000,height:520,dpr:2,
        view:view||def.view||instrument.views?.[0]?.[0]||'main',tick,playing:false,reduce:true,
        now:0,zoom:1,yaw:0,pitch:0,selected:trial.state.selected});
      const encoded=canvas.toDataURL('image/jpeg',.93).split(',')[1];
      surface.destroy?.();
      canvas.remove();
      return {encoded,keys:trial.read()};
    },{scene,tick,preset,changes,view});
    const jpg=Buffer.from(encoded,'base64');
    if(jpg.length<8000)throw Error('Incomplete plate '+slug);
    gallery[slug]={url,scene,tick,keys};
    fs.writeFileSync(join(folder,slug+'.jpg'),jpg);
    console.log(slug, jpg.length);
  }
  fs.writeFileSync(join(folder,'plates.json'),JSON.stringify(gallery,null,2)+'\n');
} finally {await browser.close();}
