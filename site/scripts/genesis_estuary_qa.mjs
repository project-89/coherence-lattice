// Source-only Chrome render checks. Pass width height tick --print for an
// image at CSS resolution. --soft disables WebGL, --cut closes the pipe,
// --empty leaves the garden off and --journey starts at the first light.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {attachCollectors,launchBrowser,resolveChromePath} from '../qa/lib/browser.mjs';

const argv=process.argv.slice(2),[width,height,tick]=argv.filter(x=>!x.startsWith('--')).map(Number);
const soft=argv.includes('--soft');
const cases=width?[[width,height,1,tick||0]]:argv.includes('--journey')?[
  [780,480,1,607],[860,590,1,608],[320,200,2,632],[480,510,1,776],[1140,610,1,794]
]:[
  [320,200,1,0],[320,200,2,23],[1440,760,1,48],[1180,422,1,63],
  [375,515,2,66],[860,590,1,168],[920,530,1,177],[430,280,2,189],[820,245,1,412]
];
const origin='http://estuary.genesis.test';
const {default:puppeteer}=await import(createRequire(new URL('../qa/package.json',import.meta.url)).resolve('puppeteer-core'));
const browser=soft?await puppeteer.launch({headless:'new',executablePath:resolveChromePath(),
  args:['--disable-webgl','--disable-gpu','--no-sandbox']}):(await launchBrowser()).browser;
try{
  const page=await browser.newPage(),{state:errors}=attachCollectors(page,origin);
  await page.setRequestInterception(true);
  page.on('request',async req=>{
    const u=new URL(req.url());
    if(u.origin!==origin)return req.abort();
    if(u.pathname==='/')return req.respond({contentType:'text/html',body:'<!doctype html><body></body>'});
    if(u.pathname==='/favicon.ico')return req.respond({status:204});
    if(!u.pathname.startsWith('/js/')||!u.pathname.endsWith('.js'))return req.abort();
    try {await req.respond({contentType:'text/javascript',body:await readFile(new URL('../src'+u.pathname,import.meta.url))});}
    catch {await req.respond({status:404});}
  });
  await page.goto(origin+'/');
  const frames=await page.evaluate(async({cases,print,soft,argv})=>{
    const {origin}=await import('/js/genesis/world/origin.js');
    const {Trial}=await import('/js/genesis/engine.js');
    const journey=argv.includes('--journey');
    const preset=origin.presets.find(p=>journey?p.params?.journey:p.view==='estuary');
    const trial=new Trial(origin,{initial:{...preset.params,motor:!argv.includes('--cut')},
      events:argv.includes('--empty')?[]:preset.events});
    const c=document.createElement('canvas'),r=origin.renderers.estuary(c);
    const gl=c.getContext('webgl2');
    if(soft===!!gl)throw Error('Unexpected WebGL availability');
    const frames=[];
    for(const [width,height,dpr,tick] of cases){
      const {state:s,params:p}=trial.seek(tick);
      const info={width,height,dpr,view:'estuary',tick,now:0,playing:false,reduce:true,zoom:1,yaw:0,pitch:0};
      const before=JSON.stringify(s);
      const start=performance.now();
      r.draw(s,p,info);
      const ms=performance.now()-start;
      if(gl&&gl.getError())throw Error('GL error');
      if(r.pick(.5,.5,info)!==null)throw Error('Unexpected interaction');
      if(c.width!==Math.round(width*dpr)||c.height!==Math.round(height*dpr))throw Error('Wrong surface size');
      if(before!==JSON.stringify(s))throw Error('Drawing altered state');
      const out=document.createElement('canvas');
      out.width=width;out.height=height;
      const ctx=out.getContext('2d');
      ctx.drawImage(c,0,0,width,height);
      const pixels=ctx.getImageData(0,0,width,height).data;
      const bright=[0,0,0];
      let dark=0;
      for(let i=0;i<pixels.length;i+=4){
        const total=pixels[i]+pixels[i+1]+pixels[i+2];
        if(total>332)bright[Math.floor(3*(i/4%width)/width)]++;
        if(total<106)dark++;
      }
      if(!print&&s.estuary&&(bright.some(v=>v<15)||dark<100))throw Error('Empty bank or centre at '+tick);
      const {cue,choice,sent,revealed,water}=s.estuary||{};
      frames.push({width,height,dpr,tick,cue,choice,sent,revealed,water:water?.slice(),
        bright,dark,ms:Math.round(ms*10)/10,image:print?out.toDataURL('image/jpeg',.955):null});
    }
    if(!print&&trial.state.estuary){
      // A real intervention changes the unrevealed demand. It must not
      // change a single painted pixel until feedback reaches the model.
      const offset=trial.tick-trial.state.estuary.age;
      const fork=trial.seek(offset+168).fork();
      fork.apply({id:'reverse'});
      function frame(t,tick){
        tick+=offset;
        t.seek(tick);
        r.draw(t.state,t.params,{width:550,height:350,dpr:1,tick});
        return c.toDataURL();
      }
      if(frame(fork,183)!==frame(trial,183))throw Error('Demand leaked before feedback');
      if(frame(fork,184)===frame(trial,184))throw Error('No visible feedback');
      const ext=gl?.getExtension('WEBGL_lose_context');
      if(ext){
        const before=frame(trial,186);
        await new Promise((resolve,reject)=>{
          const stop=setTimeout(()=>reject(Error('Context restoration timed out')),7000);
          c.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),50),{once:true});
          c.addEventListener('webglcontextrestored',()=>{clearTimeout(stop);resolve();},{once:true});
          ext.loseContext();
        });
        if(frame(trial,186)!==before)throw Error('Context restoration changed the frame');
      }
    }
    r.destroy();
    return frames;
  },{cases,print:argv.includes('--print'),soft,argv});
  assert(frames.length>0);
  for(const {image,...summary} of frames)console.log(image||JSON.stringify(summary));
  for(const [kind,issues] of Object.entries(errors))assert.deepEqual(issues,[],kind);
}finally{await browser.close();}
