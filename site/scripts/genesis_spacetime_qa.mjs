// Isolated source-level QA. All requests are served from the checkout.
// Optional --gallery prints a JPEG contact sheet as a data URL.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {launchBrowser,attachCollectors} from '../qa/lib/browser.mjs';

const origin='http://genesis.test';
const {browser}=await launchBrowser();
try{
  const page=await browser.newPage();
  const {state:issues}=attachCollectors(page,origin);
  page.on('console',msg=>{
    if(/Canvas (light field|ray tracing) enabled/.test(msg.text()))issues.consoleErrors.push(msg.text());
  });
  await page.setRequestInterception(true);
  page.on('request',async req=>{
    const url=new URL(req.url()),path=url.pathname;
    if(url.origin!==origin)return req.abort();
    if(path==='/')return req.respond({contentType:'text/html',body:'<!doctype html><body></body>'});
    if(path==='/favicon.ico')return req.respond({status:204});
    const code=path.startsWith('/js/')&&path.endsWith('.js');
    if(!code&&!(path.startsWith('/data/')&&path.endsWith('.json')))return req.abort();
    try{
      const body=await readFile(new URL((code?'../src':'../public')+path,import.meta.url));
      await req.respond({contentType:code?'application/javascript':'application/json',body});
    }catch{await req.respond({status:404});}
  });
  await page.goto(origin+'/');
  const result=await page.evaluate(async gallery=>{
    const {default:instruments}=await import('/js/genesis/spacetime/index.js');
    const {Trial}=await import('/js/genesis/engine.js');
    await Promise.all(instruments.map(d=>d.prepare?.()));
    const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
    const sheet=gallery?make(4*320,Math.ceil(instruments.reduce((n,d)=>n+d.views.length,0)/4)*240):null;
    const tiny=make(160,120).getContext('2d',{willReadFrequently:true});
    const original=HTMLCanvasElement.prototype.getContext;
    let force=false,contexts=[],draws=0,touches=0,slides=0,lost=0,gpu=0,passes=0;
    HTMLCanvasElement.prototype.getContext=function(key,...options){
      if(key==='webgl2'&&force)return null;
      const context=original.call(this,key,...options);
      if(key==='webgl2'&&context&&!contexts.includes(context)){
        contexts.push(context);gpu++;
        const draw=context.drawArrays.bind(context);
        context.drawArrays=(...args)=>{passes++;return draw(...args);};
      }
      return context;
    };
    const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
    function inspect(canvas,name){
      const {width,height}=tiny.canvas;
      tiny.drawImage(canvas,0,0,width,height);
      const a=tiny.getImageData(0,0,width,height).data;
      let lo=255,hi=0,visible=0;
      for(let k=0;k<a.length;k+=4){
        const y=Math.max(a[k],a[k+1],a[k+2]);
        lo=Math.min(lo,y);hi=Math.max(hi,y);
        if(y>45&&a[k+3]>155)visible++;
      }
      check(hi-lo>58&&visible>75,name+' gave a blank or low-contrast image');
      for(const gl of contexts){
        const error=gl.getError();
        check(!error||error===gl.CONTEXT_LOST_WEBGL,name+' caused WebGL error '+error);
      }
      draws++;
    }
    for(const fallback of [false,true]){
      force=fallback;
      for(const d of instruments){
        const glView=d.id==='horizon'?'lens':d.id==='afterglow'?'light':null;
        if(fallback&&!glView)continue;
        contexts=[];
        const start=passes;
        const canvas=make(1,1);
        const renderer=d.renderer(canvas),trial=new Trial(d);
        const views=fallback?d.views.filter(([key])=>[glView,'shift'].includes(key)):d.views;
        try{
          for(const [view] of views){
            const name=d.id+'/'+view;
            for(const [width,height,dpr,tick] of [[320,240,2,0],[390,522,2,57],[940,540,1,131],[1660,900,1,48]]){
              trial.seek(Math.min(tick,trial.end));
              const info={width,height,dpr,view,tick:trial.tick,yaw:width===940?.28:0,
                pitch:width===940?-.06:0,zoom:1,playing:false,reduce:true};
              const before=JSON.stringify(trial.read());
              renderer.draw(trial.state,trial.params,info);
              inspect(canvas,name+' '+width+'×'+height);
              check(before===JSON.stringify(trial.read()),name+' mutated measurements');
              if(!fallback&&width===320&&sheet){
                sheet.getContext('2d').drawImage(canvas,(slides%4)*320,Math.floor(slides/4)*240,320,240);
                slides++;
              }
              const picked=renderer.pick?.(.453,.538,info);
              if(picked){
                const child=trial.fork();
                child.apply({id:'point',view,...picked});
                child.read();touches++;
              }
            }
          }
          if(glView&&!force&&contexts.length){
            check(passes>start,d.id+' missed the available GPU');
            const info={width:600,height:340,dpr:1,view:glView,tick:trial.tick,zoom:1,pitch:0,yaw:0};
            for(const gl of contexts){
              const lose=gl.getExtension('WEBGL_lose_context');
              if(lose){lose.loseContext();lost++;}
            }
            renderer.draw(trial.state,trial.params,info);
            inspect(canvas,d.id+' after context loss');
          }
        }finally{renderer.destroy?.();}
      }
    }
    return {draws,touches,gpu,passes,lost,gallery:sheet?.toDataURL('image/jpeg',.86)};
  },process.argv.includes('--gallery'));
  for(const [kind,rows] of Object.entries(issues))assert.deepEqual(rows,[],kind);
  const {gallery,...stats}=result;
  console.log(JSON.stringify(stats));
  if(gallery)console.log(gallery);
}finally{await browser.close();}
