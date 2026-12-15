// Isolated headless Chrome QA against the source tree, with no web server.
// node site/scripts/genesis_life_qa.mjs [scene] [view] [width height tick] [--preset=N] [--print]
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launchBrowser,attachCollectors} from '../qa/lib/browser.mjs';

const [scene='all',view='all',sw,sh,st]=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const preset=process.argv.find(x=>x.startsWith('--preset='))?.split('=')[1];
const sizes=sw&&sh?[[+sw,+sh,1,+(st||0)]]:
  [[320,240,2,0],[375,515,1.5,112],[980,590,1,361],[1600,880,1,430],[1080,246,1,136]];
const origin='http://life.genesis.test';
const {browser}=await launchBrowser();
try {
  const page=await browser.newPage();
  const {state:errors}=attachCollectors(page,origin);
  await page.setRequestInterception(true);
  page.on('request',async req=>{
    const u=new URL(req.url());
    if(u.origin!==origin)return req.abort();
    if(u.pathname==='/')return req.respond({contentType:'text/html',body:'<!doctype html><body></body>'});
    if(u.pathname==='/favicon.ico')return req.respond({status:204});
    if(!u.pathname.startsWith('/js/')||!u.pathname.endsWith('.js'))return req.abort();
    const data=new URL('../src'+u.pathname,import.meta.url);
    try {await req.respond({contentType:'text/javascript',body:await readFile(data)});}
    catch {await req.respond({status:404});}
  });
  await page.goto(origin+'/');
  const frames=await page.evaluate(async({scene,view,sizes,send,preset})=>{
    const {Trial}=await import('/js/genesis/engine.js');
    const {default:module}=await import('/js/genesis/life/'+(scene==='all'?'index':scene)+'.js');
    const frames=[];
    for(const m of Array.isArray(module)?module:[module]){
      const c=document.createElement('canvas'), r=m.renderer(c);
      const start=preset!=null?m.presets[Number(preset)]:null;
      const trial=new Trial(m,{initial:start?.params,events:start?.events});
      for(const [lens] of m.views) {
        if(view!=='all'&&lens!==view)continue;
        for(const [width,height,dpr,tick] of sizes){
          trial.seek(tick);
          const info={width,height,dpr,view:lens,tick,now:0,playing:false,reduce:true,zoom:1,yaw:0,pitch:0};
          const before=JSON.stringify(trial.state);
          const paint=t=>r.draw(t.state,t.params,info);
          const t0=performance.now();
          paint(trial);
          const ms=performance.now()-t0;
          if(c.width!==Math.round(width*dpr)||c.height!==Math.round(height*dpr))throw Error('Wrong surface size');
          if(before!==JSON.stringify(trial.state))throw Error('Drawing altered state');
          const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          let light=0,ink=0;
          for(let i=0;i<pixels.length;i+=44) {
            const luminance=pixels[i]+pixels[i+1]+pixels[i+2];
            if(luminance>285)light++;
            if(luminance<130)ink++;
          }
          if(light<10||ink<10)throw Error(m.id+'/'+lens+' '+width+'x'+height+' at '+tick+' invalid contrast '+light+' '+ink);
          const image=send&&c.toDataURL('image/jpeg',.92);
          if(lens==='close'&&trial.state.live.bodies.length){
            const b=trial.state.live.bodies[trial.state.selected];
            const pos=r.pick(.5,.515,info);
            if(Math.abs(pos.x*64-b.x)>1e-9||Math.abs(pos.y*40-b.y)>1e-9)throw Error('Centre pick failed');
            const size=Math.min(width/8.3,height/8.85);
            const target=r.pick(.5-1.52*size/width,.515-1.65*size/height,info);
            const {feeler,period,W,H}=await import('/js/genesis/life/pool.js');
            const [left,top]=feeler(b,-1);
            if(Math.abs(target.x*W-period(left,W))>1e-9||Math.abs(target.y*H-period(top,H))>1e-9)throw Error('Feeler pick failed');
          }
          const bounds=[.5,.32,.68,.22,.78];
          let touched=false;
          for(const x of bounds)for(const y of bounds){
            if(touched)continue;
            const point=r.pick(x,y,info);
            if(!point)continue;
            const child=trial.fork();
            child.apply({id:'point',...point,view:lens});
            child.read();
            paint(child);
            touched=true;
          }
          if(!touched)throw Error('No usable touch target');
          if(before!==JSON.stringify(trial.state))throw Error('Child mutation');
          frames.push({name:m.id,view:lens,width,height,tick,light,ink,ms:Math.round(ms*10)/10,image});
        }
      }
      r.destroy?.();
    }
    return frames;
  },{scene,view,sizes,preset,send:process.argv.includes('--print')});
  assert(frames.length>0);
  for(const {image,...summary} of frames)console.log(image||JSON.stringify(summary));
  for(const [kind,issues] of Object.entries(errors))assert.deepEqual(issues,[],kind);
} finally {await browser.close();}
