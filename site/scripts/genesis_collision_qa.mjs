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
const origin='http://collision.invalid', {browser}=await launchBrowser();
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
      body:'<!doctype html><meta charset=utf-8><title>Genesis collision test</title>'});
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
  const result=await page.evaluate(async save=>{
    const {default:[scene]}=await import('/js/genesis/collision/index.js');
    const {Trial}=await import('/js/genesis/engine.js');
    await scene.prepare();
    const main=document.createElement('canvas'), renderer=scene.renderer(main);
    const copy=document.createElement('canvas');
    copy.width=96; copy.height=64;
    const ctx=copy.getContext('2d',{willReadFrequently:true});
    let info, count=0, picks=0, textBoxes=[];
    const shots=[], issues=[], durations=[];
    const base=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(txt,x,y,...args){
      if(this.canvas===main){
        const w=this.measureText(txt).width;
        const left=x-(this.textAlign==='center'?w*.5:this.textAlign==='right'?w:0);
        if(left<-.25 || left+w>info.width+.25 || y<1 || y>info.height-1)
          issues.push([info.view,info.width,info.height,txt,left,y,w]);
        if(info.view==='chamber' && info.height===130) {
          for(const other of textBoxes) {
            if((txt==='H'||txt==='D'||other.txt==='H'||other.txt==='D') && Math.abs(y-other.y)<14
                && left<other.right+2 && left+w>other.left-2) issues.push(['Overlap',other.txt,txt]);
          }
          textBoxes.push({txt,left,y,right:left+w});
        }
      }
      return base.call(this,txt,x,y,...args);
    };
    for(const [width,height,dpr] of [[320,240,1],[375,510,2],[880,472,1],[1420,685,1.5],[224,210,1],[320,130,1]]){
      for(const [view] of scene.views) {
        if(scene.renderers?.[view]) continue;
        for(const [tick,incident] of [[0,23],[86,23],[162,23],[scene.end,23],[scene.end,12]]){
          const t=new Trial(scene,{initial:{incident}}).seek(tick);
          info={width,height,dpr,view,tick,playing:false,reduce:false,now:0,zoom:1,yaw:0,pitch:0};
          const before=JSON.stringify([t.state,t.params]);
          textBoxes=[];
          renderer.draw(t.state,t.params,info);
          if(before!==JSON.stringify([t.state,t.params])) throw Error('Renderer altered the trial');
          ctx.drawImage(main,0,0,copy.width,copy.height);
          const px=ctx.getImageData(0,0,copy.width,copy.height).data;
          let hits=0;
          for(let i=1;i<px.length;i+=4) if(px[i]>78) hits++;
          if(hits<24) throw Error('Blank '+view+' frame '+width+' at '+tick);
          if(save && [320,880,375].includes(width) && incident===23
             && (tick===scene.end || view==='chamber' && (tick===162||tick===86||tick===0)))
            shots.push([view+'-'+width+'x'+height+'-'+tick,main.toDataURL()]);
          count++;
          for(const [u,v] of [[.145,.25],[.5,.28],[.65,.33],[.5,.73],[.65,.79]]) {
            const point=renderer.pick(u,v,info);
            if(!point) continue;
            const fork=t.fork();
            fork.apply({id:'point',view,...point});
            const reading=fork.read();
            if((view==='chamber'?reading.density:reading.probeV)===null) throw Error('Missing '+view+' reading');
            textBoxes=[];
            renderer.draw(fork.state,fork.params,info);
            picks++;
          }
        }
      }
    }
    const flight=new Trial(scene);
    for(let i=0;i<64;i++) {
      flight.advance();
      info={width:980,height:538,dpr:1.5,view:'chamber',tick:flight.tick,playing:true};
      const start=performance.now();
      renderer.draw(flight.state,flight.params,info);
      durations.push(performance.now()-start);
    }
    const a=new Trial(scene).seek(100), b=a.fork();
    b.apply({id:'param',key:'frozen',value:true});
    a.seek(scene.end); b.seek(scene.end);
    if(a.read().right!==b.read().right || a.read().K2===b.read().K2) throw Error('Frozen control failed');
    return {count,picks,issues,shots,medianMs:durations.sort((a,b)=>a-b)[32],exit:a.state.exit};
  },!!output);
  for(const [tag,src] of result.shots)
    await writeFile(resolve(output,tag+'.png'),Buffer.from(src.split(',')[1],'base64'));
  delete result.shots;
  console.log({...result,issues:result.issues.slice(0,8)});
  assert.deepEqual(errors,[]);
  assert.equal(result.issues.length,0);
  assert.ok(result.picks>60 && result.count>60);
  assert.equal(result.exit,'exchange');

  // Mount the real Genesis Stage in the isolated fixture. A drag must orbit
  // the volume without adding trial events. A tap records a physical point.
  const start=await page.evaluate(async()=>{
    const {Stage}=await import('/js/genesis/stage.js');
    const {default:[i]}=await import('/js/genesis/collision/index.js');
    const {Trial}=await import('/js/genesis/engine.js');
    document.body.innerHTML='<style>canvas{width:540px;height:300px}</style>'+
      '<main id="stage"><div id="primary"></div><div id="secondary"></div></main>'+
      '<span id="camera"></span><span id="compare"></span><span id="sound"></span>'+
      '<label><select id="view-select"></select></label><output id="notice"></output>';
    const trial=new Trial(i).seek(162);
    const session={instrument:i,active:trial,view:'volume',camera:{zoom:1,yaw:0,pitch:0},runs:()=>[trial]};
    const stage=new Stage(session,e=>trial.apply(e));
    stage.reset();stage.draw(false);
    if(!stage.cameraActive || document.getElementById('camera').hidden) throw Error('Inactive volume camera');
    window.testStage=stage;
    const r=stage.surfaces[0].canvas.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  });
  await page.mouse.move(start.x,start.y);
  await page.mouse.down();
  await page.mouse.move(start.x+46,start.y-24,{steps:3});
  await page.mouse.up();
  const target=await page.evaluate(async()=>{
    const {viewOf}=await import('/js/genesis/collision/volume-field.js');
    const stage=window.testStage, {camera,active}=stage.session;
    const slot=stage.surfaces[0];
    slot.canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-40,cancelable:true}));
    if(camera.zoom<=1 || !camera.yaw || !camera.pitch || active.tape.events.length)
      throw Error('Drag or wheel changed a trial or failed to move the camera');
    stage.draw(false);
    const {x}=active.state, c=viewOf(x,slot.info);
    const r=slot.canvas.getBoundingClientRect();
    return {x:r.left+c.cx+c.k*c.axis[0]*x[1],y:r.top+c.cy-c.k*c.axis[1]*x[1]};
  });
  await page.mouse.click(target.x,target.y);
  const camera=await page.evaluate(()=>{
    const stage=window.testStage,t=stage.session.active;
    const density=t.read().localDensity;
    stage.session.view='chamber';
    stage.reset();stage.draw(false);
    if(stage.cameraActive || !document.getElementById('camera').hidden) throw Error('Camera leaked into Collision');
    stage.clear();stage.observer.disconnect();delete window.testStage;
    return {events:t.tape.events.length,density};
  });
  assert.equal(camera.events,1);
  assert.ok(camera.density>.2);
  console.log('Stage orbit, zoom, tap and chamber return',camera);

  const map=await page.evaluate(async save=>{
    const {default:[i]}=await import('/js/genesis/collision/index.js');
    const {outcomeLayout}=await import('/js/genesis/collision/outcomes.js');
    const {makeArchive}=await import('/js/genesis/collision/launches.js');
    const {readData}=await import('/js/genesis/matter/physics.js');
    const {Trial}=await import('/js/genesis/engine.js');
    const archive=makeArchive(await readData('genesis/launches'));
    const canvas=document.createElement('canvas'), renderer=i.renderers.outcomes(canvas);
    const context=canvas.getContext('2d'), issues=[],shots=[];
    const original=context.fillText;
    let count=0,picks=0,info,labels;
    context.fillText=function(txt,x,y,...args) {
      const w=this.measureText(txt).width;
      const left=x-(this.textAlign==='center'?w*.5:this.textAlign==='right'?w:0);
      const right=left+w, font=parseFloat(this.font.match(/([.0-9]+)px/)[1]);
      if(left<-.25 || right>info.width+.25 || y<font*.42 || y>info.height-font*.42)
        issues.push(['clipping',info.width,info.height,txt,left,y,w]);
      for(const other of labels) {
        if(Math.abs(y-other.y)<.46*(font+other.font) && left<other.right+1 && right>other.left-1)
          issues.push(['overlap',info.width,info.height,txt,other.txt]);
      }
      labels.push({txt,left,right,y,font});
      original.call(this,txt,x,y,...args);
    };
    function frame(t) {
      const before=JSON.stringify([t.params,t.state]);
      labels=[];
      renderer.draw(t.state,t.params,info);
      if(JSON.stringify([t.params,t.state])!==before) throw Error('Outcomes modified a trial');
      count++;
    }
    for(const [width,height,dpr] of [[224,130,1],[224,210,1],[254,414,1],[320,130,1],
      [320,240,1],[320,568,1],[375,510,2],[390,680,2],[575,442,1],[642,412,1],[704,300,1],
      [880,472,1],[1420,685,1.5],[1900,1100,1]]) {
      info={width,height,dpr,view:'outcomes',tick:83,playing:false};
      for(const [isotope,vibration,phase,incident] of [['D',0,0,23],['D',3,0,16],['D',3,345,16.5],
        ['D',4,60,15],['H',.5,270,26],['H',4,360,6],['H',3.1,330,16.2]]) {
        const t=new Trial(i,{initial:{isotope,vibration,phase,incident}}).seek(info.tick);
        if(i.preparation(t.state,t.params,info.view)!==null) throw Error('Unexpected automatic launch');
        frame(t);
        if(renderer.pick(0,0)) throw Error('Picked an axis title');
        const plane=archive.plane(t.params),focus=plane.locate(t.params);
        const {main,detail}=outcomeLayout(plane,focus,info);
        const shot=tag=>{
          if(save)shots.push(['outcomes-'+width+'x'+height+'-'+isotope+'-'+vibration+'-'+phase+tag,canvas.toDataURL()]);
        };
        const saveFrame=isotope==='D' && [224,320,375,880,1420].includes(width);
        if(saveFrame)shot('');
        for(const box of detail?[main,detail]:[main]) {
          const i0=focus.i, j0=focus.j;
          const point=renderer.pick(box.cx(i0)/width,box.cy(j0)/height);
          if(!point) throw Error('Missing launch in magnifier or map');
          const branch=t.fork();
          branch.apply({id:'point',view:info.view,...point});
          const setting=i.preparation(branch.state,branch.params,info.view);
          const sample=focus.shot;
          if(!setting||Object.keys(setting).length!==4||
            Object.keys(setting).some(key=>setting[key]!==sample[key])) throw Error('Wrong archive pick');
          if(branch.read().archiveTime!==sample.time||branch.read().time!==t.read().time)
            throw Error('Confused live and archived readings');
          if(i.preparation(branch.state,branch.params,'chamber')!==null) throw Error('Leaked launch button');
          frame(branch);picks++;
          if(saveFrame && box===main && vibration===3)shot('-selected');
          frame(t);
        }
      }
    }
    return {count,picks,issues,shots};
  },!!output);
  for(const [tag,src] of map.shots)
    await writeFile(resolve(output,tag+'.png'),Buffer.from(src.split(',')[1],'base64'));
  delete map.shots;
  console.log('Outcomes',{...map,issues:map.issues.slice(0,10)});
  assert.equal(map.issues.length,0);
  assert.ok(map.picks>120);
  assert.deepEqual(errors,[]);

  // A real pointer event in a narrow portrait stage chooses the timeout
  // through the zero-vibration overview. Then a neighbouring phase in the
  // magnifier starts a second, fully independent classical trajectory.
  const cell=await page.evaluate(async()=>{
    const {Session,Notebook}=await import('/js/genesis/session.js');
    const {Stage}=await import('/js/genesis/stage.js');
    const {makeArchive}=await import('/js/genesis/collision/launches.js');
    const {outcomeLayout}=await import('/js/genesis/collision/outcomes.js');
    const {readData}=await import('/js/genesis/matter/physics.js');
    const session=new Session(new Notebook());
    await session.enter('collision',{initial:{incident:23,isotope:'D'}});
    session.view='outcomes';
    const stage=new Stage(session,e=>{session.apply(e);stage.request();});
    const css=document.createElement('style');
    css.textContent='#primary canvas{width:320px;height:510px}';
    document.head.appendChild(css);
    const archive=makeArchive(await readData('genesis/launches'));
    function position(key,i,j) {
      stage.reset();stage.draw(false);
      const slot=stage.surfaces[0], rect=slot.canvas.getBoundingClientRect();
      const p=session.active.params, plane=archive.plane(p);
      const box=outcomeLayout(plane,plane.locate(p),slot.info)[key];
      if(stage.cameraActive) throw Error('Map inherited the volume camera');
      return {x:rect.left+box.cx(i),y:rect.top+box.cy(j)};
    }
    function launch(){
      const t=session.active;
      if(t.tape.events.length!==1||t.tape.events[0].view!=='outcomes') throw Error('Expected one map event');
      const picked=t.instrument.preparation(t.state,t.params,session.view);
      const recorded=t.state.probe;
      session.start({initial:{...t.params,...picked}});
      session.view='chamber';
      stage.reset();stage.draw(false);
      const trial=session.active;
      if(trial.state.probe||trial.tape.events.length||trial.tick) throw Error('Leaked archive into a new flight');
      trial.seek(trial.end);
      if(trial.state.exit!==recorded.exit||trial.read().time!==recorded.time)
        throw Error('Fresh run disagreed with the selected archive record');
      return {picked,exit:trial.state.exit};
    }
    window.outcomesTest={stage,position,launch};
    return position('main',20,6);
  });
  await page.mouse.click(cell.x,cell.y);
  const next=await page.evaluate(()=>{
    const {stage,position,launch}=window.outcomesTest;
    if(stage.session.active.params.vibration!==0) throw Error('A tap changed the active vibration');
    const result=launch();
    stage.session.view='outcomes';
    return {result,...position('detail',20,1)};
  });
  assert.deepEqual(next.result,{picked:{incident:16,isotope:'D',vibration:3,phase:0},exit:'timeout'});
  await page.mouse.click(next.x,next.y);
  const result2=await page.evaluate(()=>{
    const {stage,launch}=window.outcomesTest;
    const live=launch();
    stage.clear();stage.observer.disconnect();delete window.outcomesTest;
    return live;
  });
  assert.deepEqual(result2,{picked:{incident:16,isotope:'D',vibration:3,phase:15},exit:'exchange'});
  console.log('Portrait Stage tap and fresh Session trajectories',next.result,result2);

  for(const forceCanvas of [false,true]) {
    const volume=await page.evaluate(async (fallback,save)=>{
      const {default:[i]}=await import('/js/genesis/collision/index.js');
      const {viewOf}=await import('/js/genesis/collision/volume-field.js');
      const {Trial}=await import('/js/genesis/engine.js');
      if(fallback) for(const cls of [HTMLCanvasElement,OffscreenCanvas]) {
        const get=cls.prototype.getContext;
        cls.prototype.getContext=function(kind,...args) {
          return kind==='webgl2'?null:get.apply(this,[kind,...args]);
        };
      }
      const canvas=document.createElement('canvas'), renderer=i.renderers.volume(canvas);
      if(!!renderer.gl===fallback) throw Error(fallback?'Forced Canvas failed':'WebGL2 unavailable or shader compilation failed');
      const copy=document.createElement('canvas');
      copy.width=96; copy.height=64;
      const ctx=copy.getContext('2d',{willReadFrequently:true});
      let count=0,picks=0,info;
      const shots=[],issues=[],times=[],labels=[];
      const fill=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(txt,x,y,...args){
        if(this.canvas===canvas) {
          const w=this.measureText(txt).width;
          const left=x-(this.textAlign==='center'?w*.5:this.textAlign==='right'?w:0);
          if(left<-.25 || left+w>info.width+.25 || y<1 || y>info.height-1)
            issues.push([info.width,info.height,txt,left,y,w]);
          for(const previous of labels) {
            if(Math.abs(y-previous.y)<10 && left<previous.end && left+w>previous.left)
              issues.push(['volume overlap',info.width,info.height,txt,previous.txt]);
          }
          labels.push({txt,left,end:left+w,y});
        }
        return fill.call(this,txt,x,y,...args);
      };
      function frame(t) {
        labels.length=0;
        const before=JSON.stringify([t.params,t.state]);
        const start=performance.now();
        renderer.draw(t.state,t.params,info);
        ctx.drawImage(canvas,0,0,copy.width,copy.height);
        const pixels=ctx.getImageData(0,0,copy.width,copy.height).data;
        if(info.playing) times.push(performance.now()-start);
        if(renderer.gl && renderer.gl.getError()!==renderer.gl.NO_ERROR) throw Error('WebGL volume error');
        if(before!==JSON.stringify([t.params,t.state])) throw Error('Volume renderer mutated a trial');
        let hits=0;
        for(let k=1;k<pixels.length;k+=4) if(pixels[k]>64) hits++;
        if(hits<45) throw Error('Blank volume at '+info.width+' × '+info.height+' tick '+t.tick+' ('+hits+' lit samples)');
        count++;
        return pixels;
      }
      const diff=(a,b)=>b.reduce((s,v,k)=>s+Math.abs(v-a[k]),0)/b.length;
      for(const [width,height,dpr] of [[224,130,1],[320,130,1],[320,240,1],[375,510,2],[880,472,1],[1420,685,1.5]]){
        for(const [tick,yaw,pitch,zoom] of [[0,0,0,1],[162,0,0,1],[172,.59,-.68,1.5],[i.end,0,0,1]]) {
          info={width,height,dpr,view:'volume',tick,playing:false,reduce:false,zoom,yaw,pitch};
          const t=new Trial(i).seek(tick), picture=frame(t);
          const shot=tag=>{
            if(save) shots.push([(fallback?'canvas':'gl')+'-'+width+'x'+height+'-'+tick+tag,canvas.toDataURL()]);
          };
          if(width<=880) shot('');
          const c=viewOf(t.state.x,info), hit=t.state.x[1];
          const point=renderer.pick((c.cx+c.k*c.axis[0]*hit)/width,(c.cy-c.k*c.axis[1]*hit)/height);
          if(!point) throw Error('Missed central H');
          const branch=t.fork();
          branch.apply({id:'point',view:'volume',...point});
          if(!(branch.read().localDensity>.2) || branch.read().density!==null || branch.read().probeV!==null)
            throw Error('Unexpected 3D readout');
          picks++;
          if(tick===162 && width===880) {
            const ring=t.fork(), point=renderer.pick(.53,.369);
            if(!point) throw Error('Missing off-axis point');
            ring.apply({id:'point',view:'volume',...point});
            const reading=ring.read().localDensity;
            frame(ring);shot('-ring');
            info.yaw=1.09;info.pitch=-.25;
            const oblique=frame(t);shot('-end');
            if(diff(picture,oblique)<2) throw Error('Orbit had no effect');
            frame(ring);
            if(reading!==ring.read().localDensity) throw Error('Camera altered the probe');
            info.yaw=0;info.pitch=0;
            const dense=t.fork();
            dense.apply({id:'param',key:'shell',value:.20});
            const changed=frame(dense);shot('-dense');
            if(diff(picture,changed)<.2) throw Error('Changing the isodensity had no effect');
            const replay=frame(t);
            if(diff(picture,replay)>.05) throw Error('Cached a different trial or camera');
          }
        }
      }
      const t=new Trial(i);
      for(let j=0;j<12;j++){
        t.advance();
        info={width:390,height:490,dpr:2,view:'volume',tick:t.tick,playing:true,reduce:false,zoom:1,yaw:.02*j,pitch:.01*j};
        frame(t);
      }
      renderer.destroy();
      return {count,picks,issues,shots,medianPhoneMs:times.sort((a,b)=>a-b)[6]};
    },forceCanvas,!!output);
    for(const [tag,src] of volume.shots)
      await writeFile(resolve(output,tag+'.png'),Buffer.from(src.split(',')[1],'base64'));
    delete volume.shots;
    console.log(forceCanvas?'2D fallback':'WebGL2',volume);
    assert.equal(volume.picks,24);
    assert.deepEqual(volume.issues,[]);
    assert.deepEqual(errors,[]);
  }
} finally {
  await browser.close();
}
