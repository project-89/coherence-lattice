// Standalone renderer smoke test. Serve the source modules and public JSON
// from memory with request interception. No site build or HTTP listener.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {launchBrowser} from '../qa/lib/browser.mjs';

const origin='http://matter.invalid';
const {browser}=await launchBrowser();
try {
  for (const fallback of [false,true]) {
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    await page.setRequestInterception(true);
    page.on('request',async request=>{
      const {pathname,origin:site}=new URL(request.url());
      if (site!==origin) {
        errors.push('Unexpected origin '+site);
        return request.abort();
      }
      if (pathname==='/') return request.respond({status:200,contentType:'text/html',
        body:'<!doctype html><meta charset=utf-8><title>Genesis Matter renderer</title>'});
      if (pathname==='/favicon.ico') return request.respond({status:204});
      const source=pathname.startsWith('/js/');
      try {
        const file=new URL((source?'../src':'../public')+pathname,import.meta.url);
        const body=await readFile(file);
        return request.respond({status:200,contentType:source?'text/javascript':'application/json',body});
      } catch {
        errors.push('Missing '+pathname);
        return request.respond({status:404});
      }
    });
    await page.goto(origin);
    const result=await page.evaluate(async fallback=>{
      if (fallback) {
        for (const cls of [HTMLCanvasElement,OffscreenCanvas]) {
          const get=cls.prototype.getContext;
          cls.prototype.getContext=function(kind,...args) {
            return kind==='webgl2'?null:get.apply(this,[kind,...args]);
          };
        }
      }
      const {default:lab}=await import('/js/genesis/matter/index.js');
      const {Trial}=await import('/js/genesis/engine.js');
      const surface=document.createElement('canvas');
      const gl=!!surface.getContext('webgl2');
      const copy=document.createElement('canvas');
      copy.width=96; copy.height=64;
      const ctx=copy.getContext('2d',{willReadFrequently:true});
      let main,info,scene,frames=0,picks=0;
      const text=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(label,x,y,...args) {
        if (this.canvas===main) {
          const w=this.measureText(label).width;
          const p=this.getTransform().transformPoint({x,y});
          const left=p.x/info.dpr-(this.textAlign==='right'?w:this.textAlign==='center'?w*.5:0);
          if (left < -1 || left+w>info.width+1 || p.y<0 || p.y/info.dpr>info.height)
            throw Error(scene+' '+info.view+' clipped label '+label);
        }
        return text.call(this,label,x,y,...args);
      };
      for (const m of lab) {
        if (fallback && !['nuclei','atoms','bonding'].includes(m.id)) continue;
        scene=m.id;
        await m.prepare();
        main=document.createElement('canvas');
        const renderer=m.renderer(main);
        const starts=m.id==='reactions'?m.controls[0].options.map(([path])=>({path})):
          m.id==='nuclei'?[{charge:'2'},{charge:'3'},{charge:'4'}]:
          m.id==='bonding'?[{},{start:'6',species:'helium'}]:[{}];
        for (const initial of starts) {
          const t=new Trial(m,{initial});
          t.seek(Math.floor((m.end??240)/2));
          for (const [view] of m.views) {
            if (fallback && m.id==='atoms' && view!=='volume') continue;
            if (fallback && m.id==='bonding' && view!=='cloud') continue;
            const sizes=[[320,240,1],[765,414,1.5]];
            if(m.id==='reactions') sizes.push([320,152,1],[390,412,2]);
            for (const [width,height,dpr] of sizes) {
              info={width,height,dpr,view,tick:t.tick,playing:false,reduce:false,now:0,zoom:1,
                yaw:width===320?0:-.28,pitch:width===320?0:.2};
              const before=JSON.stringify([t.state,t.params]);
              renderer.draw(t.state,t.params,info);
              if (JSON.stringify([t.state,t.params])!==before) throw Error(scene+' renderer mutated a trial');
              ctx.drawImage(main,0,0,copy.width,copy.height);
              const px=ctx.getImageData(0,0,copy.width,copy.height).data;
              let lo=255,hi=0;
              for (let k=1;k<px.length;k+=4) {
                lo=Math.min(lo,px[k]); hi=Math.max(hi,px[k]);
              }
              if (hi-lo<15) throw Error(scene+' '+view+' blank frame');
              frames++;
              for (const [u,v] of [[0,0],[.5,.5],[.4,.8],[1,1]]) {
                const point=renderer.pick?.(u,v,info);
                if (!point) continue;
                const branch=t.fork();
                branch.apply({id:'point',view,...point});
                branch.read();
                picks++;
              }
            }
          }
        }
        renderer.destroy?.();
      }
      return {gl,frames,picks};
    },fallback);
    assert.deepEqual(errors,[]);
    assert.ok(result.frames>10 && result.picks>0);
    if (fallback) assert.equal(result.gl,false);
    console.log(fallback?'Forced Canvas 2D':'Default renderer',result);
    await page.close();
  }
} finally {
  await browser.close();
}
