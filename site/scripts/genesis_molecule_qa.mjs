// Exercise the unbuilt instrument in Chrome. Every request is fulfilled from
// the local source tree. Optional screenshot output goes outside the repository.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {launchBrowser} from '../qa/lib/browser.mjs';

const output=process.argv[2];
if(output) {
  assert(!resolve(output).startsWith(fileURLToPath(new URL('../../',import.meta.url))));
  await mkdir(output,{recursive:true});
}
const origin='http://molecule.invalid', {browser}=await launchBrowser();
try {
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  await page.setRequestInterception(true);
  page.on('request',async req=>{
    const url=new URL(req.url());
    if(url.origin!==origin) {
      errors.push('Unexpected request '+url.origin);
      return req.abort();
    }
    const path=url.pathname;
    if(path==='/') return req.respond({status:200,contentType:'text/html',
      body:'<!doctype html><meta charset=utf-8><title>Genesis molecule test</title>'});
    if(path==='/favicon.ico') return req.respond({status:204});
    const source=path.startsWith('/js/');
    try {
      const body=await readFile(new URL((source?'../src':'../public')+path,import.meta.url));
      return req.respond({status:200,contentType:source?'text/javascript':'application/json',body});
    } catch {
      errors.push('Missing '+path);
      return req.respond({status:404});
    }
  });
  await page.goto(origin);
  page.on('console',m=>{if(m.type()==='warn'||m.type()==='warning') console.log(m.text().slice(0,500));});
  // Pass real pointer events through the shared stage. The tapped position
  // must survive both a view switch and a new launch in one comparison arm.
  const start=await page.evaluate(async()=>{
    const {Stage}=await import('/js/genesis/stage.js');
    const {Session,Notebook}=await import('/js/genesis/session.js');
    document.body.innerHTML='<style>canvas{width:375px;height:510px}.split canvas{width:320px;height:130px}</style>'+
      '<main id="stage"><div id="primary"></div><div id="secondary"></div></main>'+
      '<span id="camera"></span><span id="compare"></span><span id="sound"></span>'+
      '<label><select id="view-select"></select></label><output id="notice"></output>';
    const session=new Session(new Notebook());
    await session.enter('molecule',{cursor:145});
    const stage=new Stage(session,e=>{session.apply(e);stage.request();});
    stage.reset();stage.draw(false);
    if(!stage.cameraActive) throw Error('Encounter camera unavailable');
    window.fixture=stage;
    const r=stage.surfaces[0].canvas.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  });
  await page.mouse.move(start.x,start.y);
  await page.mouse.down();
  await page.mouse.move(start.x+42,start.y-24,{steps:4});
  await page.mouse.up();
  await page.mouse.wheel({deltaY:-40});
  await page.waitForFunction(()=>window.fixture.session.camera.zoom>1);
  const target=await page.evaluate(async()=>{
    const {geometry}=await import('/js/genesis/molecule/field.js');
    const stage=window.fixture,{camera,active}=stage.session;
    if(!camera.yaw || !camera.pitch || active.tape.events.length) throw Error('Orbit changed a trial or failed');
    stage.draw(false);
    const {x}=active.state,slot=stage.surfaces[0],r=slot.canvas.getBoundingClientRect();
    const [u,v]=geometry(x,slot.info).project(x[2],x[3]);
    return {x:r.left+u,y:r.top+v};
  });
  await page.mouse.click(target.x,target.y);
  const comparison=await page.evaluate(async()=>{
    const stage=window.fixture,{session}=stage,t=session.active;
    const density=t.read().density;
    if(!(density>.15) || t.tape.events.length!==1) throw Error('Pointer missed B');
    session.view='density';
    stage.reset();stage.draw(false);
    if(stage.cameraActive || t.read().density!==density) throw Error('View switch changed the point');
    session.compare();
    session.apply({id:'param',key:'impact',value:1});
    await session.seek(600);
    session.view='flight';
    stage.reset();stage.draw(false);
    const runs=session.runs();
    const event=t.tape.events[0];
    if(!runs.every(r=>r.tape.events.length===1 && r.tape.events[0].x===event.x && r.tape.events[0].y===event.y))
      throw Error('Fork lost the lab coordinate');
    stage.clear();stage.observer.disconnect();delete window.fixture;
    return {density,channels:runs.map(r=>r.read().exchange)};
  });
  assert.deepEqual(comparison.channels,[1,0]);
  console.log('Stage orbit, zoom, point, view switch and Session replay',comparison);
  for(const fallback of [false,true]) {
    const result=await page.evaluate(async(fallback,save)=>{
      const {default:[ins]}=await import('/js/genesis/molecule/index.js');
      const {Trial}=await import('/js/genesis/engine.js');
      const {geometry}=await import('/js/genesis/molecule/field.js');
      await ins.prepare();
      if(fallback)for(const ctor of [HTMLCanvasElement,OffscreenCanvas]) {
        const get=ctor.prototype.getContext;
        ctor.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:get.apply(this,[kind,...args]);};
      }
      const trials=[
        new Trial(ins),
        new Trial(ins).seek(145),
        new Trial(ins).seek(ins.end),
        new Trial(ins,{initial:ins.presets[1].params}).seek(ins.end),
        new Trial(ins,{initial:ins.presets[5].params}).seek(ins.end),
        new Trial(ins,{initial:{...ins.presets[4].params,forces:true}}).seek(83),
      ];
      const copy=document.createElement('canvas');
      copy.width=216;copy.height=144;
      const mini=copy.getContext('2d',{willReadFrequently:true});
      const issues=[],shots=[],times=[];
      let count=0,picks=0;
      for(const [view] of ins.views) {
        if(fallback && view!=='flight')continue;
        const canvas=document.createElement('canvas');
        const renderer=(ins.renderers[view]??ins.renderer)(canvas);
        if(view==='flight' && !!renderer.gl===fallback) throw Error('Unexpected WebGL2 availability');
        let info,labels;
        const g=canvas.getContext('2d'),fill=g.fillText;
        g.fillText=function(text,x,y,...args) {
          const w=g.measureText(text).width;
          const font=parseFloat(g.font.match(/([.0-9]+)px/)[1]);
          const left=x-(g.textAlign==='center'?w*.5:g.textAlign==='right'?w:0),right=left+w;
          if(left<-.5 || right>info.width+.5 || y<font*.35 || y>info.height-font*.35)
            issues.push([view,'clipping',info.width,info.height,text,left,y]);
          for(const item of labels) {
            if(Math.abs(y-item.y)<.42*(item.font+font) && left<item.right+1 && right>item.left-1)
              issues.push([view,'overlap',info.width,info.height,text,item.text]);
          }
          labels.push({text,y,font,left,right});
          fill.call(g,text,x,y,...args);
        };
        function frame(t) {
          labels=[];
          const before=JSON.stringify([t.state,t.params]);
          const then=performance.now();
          renderer.draw(t.state,t.params,info);
          mini.drawImage(canvas,0,0,copy.width,copy.height);
          const pixels=mini.getImageData(0,0,copy.width,copy.height).data;
          if(info.playing)times.push(performance.now()-then);
          let hits=0;
          for(let j=0;j<pixels.length;j+=4) if(pixels[j]+pixels[j+1]+pixels[j+2]>160)hits++;
          if(hits<38) issues.push([view,'blank',info.width,info.height,t.tick,hits]);
          if(renderer.gl && renderer.gl.getError()!==renderer.gl.NO_ERROR) throw Error('WebGL error');
          if(before!==JSON.stringify([t.state,t.params])) throw Error('Renderer changed a trial');
          count++;
          return pixels;
        }
        for(const [width,height,dpr] of [[224,130,1],[224,210,1],[320,130,1],[320,240,1],[375,510,2],
          [465,560,1],[578,340,1],[690,278,1],[880,472,1],[1420,685,1.5]]) {
          for(const [id,t] of trials.entries()) {
            info={width,height,dpr,view,tick:t.tick,playing:false,zoom:1,pitch:0,yaw:0};
            const picture=frame(t);
            const shot=tag=>{
              if(save) shots.push([(fallback?'cpu':view)+'-'+width+'x'+height+'-'+id+tag,canvas.toDataURL()]);
            };
            if([320,375,880].includes(width) && (id===1||width===880&&(view==='flight'||!id)||id===4&&view==='states'))shot('');
            if(id!==1)continue;
            const candidates=[];
            if(view==='flight'||view==='density') {
              const coord=geometry(t.state.x,info).project(t.state.x[2],t.state.x[3]);
              candidates.push([coord[0]/width,coord[1]/height]);
            } else if(view==='states') {
              candidates.push([.23,.34],[.77,.46],[.52,.75]);
            } else candidates.push([.59,.5]);
            for(const [u,v] of candidates) {
              const pt=renderer.pick(u,v,info);
              if(!pt)continue;
              const b=t.fork();
              b.apply({id:'point',view,...pt});
              const {density,change,selectedRoot,coefficient,sampleTime}=b.read();
              if(view==='flight'||view==='density') {
                if(!(density>.15)||!Number.isFinite(change)) throw Error('Missed the central orbital');
              } else if(view==='states' ? (selectedRoot===null&&coefficient===null) : sampleTime===null)
                throw Error('No reading for '+view);
              frame(b);picks++;
            }
            if(view==='flight' && width===880) {
              const difference=p=>p.reduce((s,v,j)=>s+Math.abs(v-picture[j]),0)/p.length;
              info.pitch=.66;info.yaw=.94;info.zoom=1.34;
              if(difference(frame(t))<2) throw Error('Orbit did not change the image');
              shot('-orbit');
              info.pitch=0;info.yaw=0;info.zoom=1;
              const b=t.fork();
              b.apply({id:'param',key:'level',value:.135});
              if(difference(frame(b))<.2) throw Error('Shell level had no effect');
              shot('-shell');
              if(difference(frame(t))>.05) throw Error('Stale render on rewind');
            }
          }
        }
        if(view==='flight') {
          const moving=new Trial(ins).seek(130);
          for(let j=0;j<15;j++) {
            const now=performance.now();
            moving.advance();
            info={view,width:390,height:490,dpr:2,tick:moving.tick,playing:true,zoom:1,yaw:j*.02,pitch:.05};
            frame(moving);
            times[times.length-1]=performance.now()-now;
          }
        }
        renderer.destroy?.();
      }
      return {issues,shots,count,picks,medianPhoneMs:times.sort((a,b)=>a-b)[7]};
    },fallback,!!output);
    for(const [tag,src] of result.shots)
      await writeFile(resolve(output,tag+'.png'),Buffer.from(src.split(',')[1],'base64'));
    delete result.shots;
    result.issues=[...new Set(result.issues.map(a=>a.join(' ')))];
    console.log(fallback?'Canvas fallback':'All views',{...result,issues:result.issues.slice(0,26)});
    assert.ok(result.count>70 && result.picks>=10);
    assert.deepEqual(errors,[]);
    assert.equal(result.issues.length,0);
  }
} finally {
  await browser.close();
}
