// Optional, offline Genesis film camera. No build step, server or live page.
// Run from site/ with node scripts/genesis_film.mjs --help.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {basename,dirname,join,resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {once} from 'node:events';
import {launchBrowser} from '../qa/lib/browser.mjs';
import {byId,kinds,labOf} from '../src/js/genesis/atlas.js';
import {tapeFor,TRIAL_BUNDLE} from '../src/js/genesis/engine.js';
import {comparisons,preparedPair} from '../src/js/genesis/pairs.js';
import {readLink,sceneRecipe} from '../src/js/genesis/links.js';

const site=fileURLToPath(new URL('../',import.meta.url));
const sampleRate=48000, origin='https://genesis.local', here=fileURLToPath(import.meta.url);
const usage=`Genesis  /  offline film camera

  node scripts/genesis_film.mjs trailer
  node scripts/genesis_film.mjs trial notebook.json [--from 0 --to 144 --seconds 6]
  node scripts/genesis_film.mjs scene origin --preset 8 --view estuary --to 96
  node scripts/genesis_film.mjs scene collision --pair --view volume --to 414
  node scripts/genesis_film.mjs url '/genesis/?scene=horizon&preset=1&tick=30'

  --out FILE.mp4    Default qa/artifacts/genesis-film/Genesis.mp4 for the trailer
                    or a scene name in the same folder for a single clip
  --size 1920x1080  Even dimensions
  --fps 30          Integer output frames per second
  --clean           Instrument pixels only
  --silent          Omit audio
  --tones           Use only the instrument's sine voices, also in the trailer
  --seed N          Scene seed
  --set key=value   Scene control, repeatable
  --from N --to N   Inclusive ticks in a single clip
  --orbit N         Sweep from N degrees before the selected camera yaw into the final angle
  --seconds S       Retime a single clip. Every intermediate tick is simulated.

See docs/GENESIS_FILM.md for timing, privacy and the cue sheet.`;

function requireThat(value,message){if(!value)throw Error(message);}
function argumentsForFilm(){
  const flag={type:'boolean'},str={type:'string'};
  const {values:v,positionals:[mode,input,...extra]}=parseArgs({allowPositionals:true,options:{
    help:{...flag,short:'h'},clean:flag,silent:flag,tones:flag,pair:flag,
    orbit:str,out:str,view:str,from:str,to:str,seconds:str,preset:str,seed:str,size:str,fps:str,
    set:{...str,multiple:true}
  }});
  if(v.help||!mode){console.log(usage);process.exit(0);}
  const trailer=mode==='trailer';
  requireThat(['scene','url','trial','trailer'].includes(mode)&&!extra.length&&
    (trailer?input===undefined:!!input),usage);
  if(mode!=='scene')requireThat(!['preset','pair','seed','set'].some(k=>k in v),'Use scene for presets, pairs, seeds and controls.');
  if(trailer)requireThat(!['view','from','to','seconds','orbit'].some(k=>k in v),'The trailer has its own shots and timing.');
  if(v.pair)requireThat(v.preset==null&&!v.set,'A matched pair has its own preset and controls.');
  requireThat(!v.silent||!v.tones,'Choose either --silent or --tones.');
  const [width,height]=(v.size||'1920x1080').split('x').map(Number),fps=Number(v.fps??30);
  requireThat(/^\d+x\d+$/.test(v.size||'1920x1080')&&[width,height].every(x=>x>=2&&x%2===0),'Use two positive even dimensions, e.g. 1920x1080.');
  requireThat(Number.isInteger(fps)&&fps>=1&&fps<=240,'Use an integer frame rate from 1 to 240.');
  if(v.seconds!=null)requireThat(Number.isFinite(+v.seconds)&&+v.seconds>0,'Use a positive duration.');
  return {mode,input,v,settings:{width,height,fps,clean:!!v.clean,audio:v.silent?'silent':trailer&&!v.tones?'score + tones':'tones'}};
}

// Keep only engine-validated replay data. In particular the notebook's title,
// parent key, timestamps, notes and transfer description never reach Chrome.
function normalize(row,view){
  const spec=row.trial||row, ins=byId.get(spec.scene);
  requireThat(ins,'Unknown Genesis instrument.');
  requireThat(!row.trial||row.format===TRIAL_BUNDLE,'Unknown notebook format.');
  const trial=tapeFor(ins,spec),reference=row.reference?tapeFor(ins,row.reference):null;
  requireThat(!reference||trial.cursor===reference.cursor,'Both sides must have the same playhead.');
  const {zoom=1,yaw=0,pitch=0}=row.camera||{};
  requireThat([zoom,yaw,pitch].every(Number.isFinite)&&zoom>=.5&&zoom<=64,'Invalid camera.');
  const options=ins.views||[['main','Main']];
  view=view||row.view||options[0][0];
  requireThat(options.some(([id])=>id===view),'Unknown view for '+ins.id+'.');
  const pair=preparedPair(ins,{reference,trial,pair:row.pair});
  return {format:TRIAL_BUNDLE,trial,reference,pair,view,camera:{zoom,yaw,pitch}};
}
function recipe(q){return normalize(sceneRecipe(q));}
function resolveInput({mode,input,v}){
  if(mode==='trial')return {saved:true,row:normalize(JSON.parse(fs.readFileSync(input,'utf8')),v.view)};
  if(mode==='scene'){
    const q=new URLSearchParams({scene:input});
    for(const key of ['preset','seed','view'])if(v[key]!=null)q.set(key,v[key]);
    if(v.pair)q.set('pair','1');
    for(const item of v.set||[]){
      const i=item.indexOf('='),key=item.slice(0,i);
      requireThat(i>0&&byId.get(input)?.controls?.some(c=>c.id===key),'Use --set with an instrument control.');
      q.set(key,item.slice(i+1));
    }
    return {row:recipe(q)};
  }
  const {row,shared,trip}=readLink(input);
  return {row:normalize(row,v.view),saved:shared,stop:trip?.stop};
}

function clip(options){
  const {row,saved,stop}=resolveInput(options),{v}=options;
  const ins=byId.get(row.trial.scene),rate=stop?.rate||ins.rate;
  const from=Number(v.from??(saved?0:row.trial.cursor)),end=ins.end??Number.MAX_SAFE_INTEGER;
  const bookmark=saved?(row.trial.cursor||row.trial.horizon):stop?.to;
  const to=Number(v.to??(bookmark>from?bookmark:Math.min(end,from+Math.round((v.seconds??6)*rate))));
  requireThat(Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&from>=0&&to>=from&&to<=end,'Tick range outside this experiment.');
  const seconds=Number(v.seconds??((to-from)/rate||1));
  const shot={row,from,to,seconds,layout:'clip'};
  if(v.orbit!=null){
    requireThat(Number.isFinite(+v.orbit)&&(ins.cameraViews?ins.cameraViews.includes(row.view):ins.camera&&!ins.renderers?.[row.view]),'Use --orbit with an orbiting camera and an angle in degrees.');
    const {zoom=1,yaw=0,pitch=0}=row.camera||{};
    shot.move={from:[zoom,yaw-Math.PI*v.orbit/180,pitch],to:[zoom,yaw,pitch],push:0};
  }
  return [shot];
}

// A series of cuts. Only the origin shots share a history. Every camera
// move is sent to the renderer before drawing, including the collision push.
function trailer(){
  const journey=recipe(new URLSearchParams({scene:'origin',preset:4}));
  const scene=(scene,preset,view,params)=>recipe(new URLSearchParams({scene,preset,view,...params}));
  const move=(from,to,push=0)=>({from,to,push});
  const shot=(row,from,to,seconds,text,credit,move,layout='field')=>{
    const [start,italic='',end='']=text.split('*');
    return {row,from,to,seconds,line:start+italic+end,italic,credit,move,layout};
  };
  return [
    shot(journey,0,52,3.5,'One light keeps time.','Project 89   /   An open laboratory',move([.92,0,0],[1.08,0,0]),'opening'),
    shot(journey,53,154,2.5,'Two can *change* each other.','Origins   /   Coupled clock model',move([.96,0,0],[1.13,0,0])),
    shot(journey,361,474,3.5,'The first two are *still here.*','Same trial   /   102,400 clocks',move([.94,-.46,.12],[1.46,.24,-.15])),
    shot(scene('frontier',0,'cloth',{boundary:'safe',span:68,tile:16}),0,40,3,
      'How far can *one touch* travel?','Repeating field   /   Model'),
    shot(scene('horizon',1,'lens'),8,172,4,
      'Light bends around a *black hole.*','Schwarzschild reference   /   Illustrative disk',move([.88,-.45,.14],[1.12,.32,-.12])),
    shot(scene('collision',2,'volume'),45,413,4,
      'Which atoms leave *together?*','Hydrogen exchange   /   Model + calculated data',move([1,-.31,-.14],[1,.14,-.04],.48),'plate'),
    shot(scene('tidepool',0,'water'),25,152,3.5,
      'Can a *wake* steer a swimmer?','Tide pool   /   Model'),
    shot(scene('histories',1,'twins'),0,110,3.5,
      'One cue meets *two histories.*','Memory   /   Model',undefined,'plate'),
    shot(journey,475,607,3,'A ring *listens* to the ocean.','Back to the first trial   /   32 new clocks',move([.91,0,0],[1.06,0,0])),
    shot({...journey,view:'estuary'},728,811,5,
      'Which flower gets the *water?*','Same trial   /   We add a watering task'),
    shot(scene('bells',0,'ring'),0,58,3.5,'Change one thing. Run it again.','Phase bells   /   Model',undefined,'closing')
  ];
}

function plan(options){
  const {settings}=options;
  const shots=options.mode==='trailer'?trailer():clip(options);
  let cursor=0,elapsed=0;
  for(const shot of shots){
    const {row,from,to,seconds}=shot,ins=byId.get(row.trial.scene);
    elapsed+=seconds;
    const frames=Math.max(from===to?1:2,Math.round(elapsed*settings.fps)-cursor);
    const view=ins.views?.find(([k])=>k===row.view)?.[1]||'Main';
    const labels=row.pair?comparisons[row.pair].labels:row.reference?['Reference','Trial']:null;
    const title=row.pair==='compass'?'Does a small error change the product?':ins.title;
    const initial=ins.initialLabel?.(row.trial.initial,row.trial.seed);
    if(initial)shot.initial=initial.toUpperCase();
    Object.assign(shot,{firstFrame:cursor,frames,seconds:frames/settings.fps,title,kind:kinds[ins.kind],
      lab:labOf(ins).label,view,limits:ins.science?.limits,labels,rate:ins.rate,
      ticks:Array.from({length:frames},(_,i)=>from+Math.round(i*(to-from)/Math.max(1,frames-1)))});
    cursor+=frames;
  }
  if(settings.audio==='tones'&&!shots.some(s=>byId.get(s.row.trial.scene).sound))settings.audio='silent';
  return {shots,frames:cursor,seconds:cursor/settings.fps};
}

async function camera(browser,settings,sources){
  const page=await browser.newPage();
  const fonts={
    'newsreader-latin-opsz-normal.woff2':'@fontsource-variable/newsreader',
    'newsreader-latin-opsz-italic.woff2':'@fontsource-variable/newsreader',
    'inter-latin-wght-normal.woff2':'@fontsource-variable/inter',
    'ibm-plex-mono-latin-400-normal.woff2':'@fontsource/ibm-plex-mono'
  };
  await page.setRequestInterception(true);
  page.on('request',r=>{
    const url=new URL(r.url()),p=url.pathname,font=p.slice('/vendor/fonts/'.length);
    if(url.origin!==origin)return r.abort();
    if(p==='/')return r.respond({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><link rel="stylesheet" href="/styles/genesis.css"><body></body>'});
    if(p==='/favicon.ico')return r.respond({status:204});
    let path;
    if(p.startsWith('/vendor/fonts/')&&Object.hasOwn(fonts,font))path='node_modules/'+fonts[font]+'/files/'+font;
    else if(p.startsWith('/js/')||p==='/styles/genesis.css')path='src'+p;
    else if(p.startsWith('/data/'))path='public'+p;
    if(!path||!fs.existsSync(join(site,path)))return r.respond({status:404});
    const body=fs.readFileSync(join(site,path));
    sources[path]=sha(body);
    const contentType=({'.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.css':'text/css'})[extname(path)]||'application/octet-stream';
    return r.respond({body,contentType});
  });
  page.on('pageerror',error=>console.error('Chrome',error.message));
  await page.goto(origin+'/');
  await page.evaluate(installCamera,settings);
  return page;
}

// Evaluated once inside Chrome. Surfaces are the app's own renderers. Capture
// them synchronously, before the browser discards its WebGL drawing buffers.
async function installCamera({width:W,height:H,fps,clean,audio}){
  const {ready}=await import('/js/genesis/atlas.js');
  const {Trial}=await import('/js/genesis/engine.js');
  for(const name of ['"Newsreader Variable"','"Inter Variable"','"IBM Plex Mono"']){
    await document.fonts.load('400 48px '+name);
  }
  await document.fonts.load('italic 400 48px "Newsreader Variable"');
  await document.fonts.ready;
  const film=document.createElement('canvas');
  film.width=W;film.height=H;
  const ctx=film.getContext('2d',{alpha:false}),unit=Math.min(W/1920,H/1080);
  const dark='#040b14',paper='#fcf5e5',gold='#f0c88d',cool='#9de1da';
  const roman='"Newsreader Variable"',mono='"IBM Plex Mono"',sans='"Inter Variable"';
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  function letter(text,x,y,size,font,color,max,track=0,align='left',italic=false){
    ctx.fillStyle=color;ctx.textAlign=align;
    ctx.font=(italic?'italic ':'')+'400 '+(size*unit)+'px '+font;
    ctx.letterSpacing=track*unit+'px';
    const span=ctx.measureText(text).width;
    if(span>max)ctx.font=(italic?'italic ':'')+'400 '+(size*unit*max/span)+'px '+font;
    ctx.fillText(text,x,y);
  }
  function shade(x,y,w,h,vertical,stops){
    const gradient=ctx.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
    for(const [k,color] of stops)gradient.addColorStop(k,color);
    ctx.fillStyle=gradient;ctx.fillRect(x,y,w,h);
  }
  function mark(x,y,t){
    ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);ctx.strokeStyle=gold;
    for(let j=0;j<4;j++){
      ctx.globalAlpha*=.86;
      ctx.beginPath();ctx.ellipse(0,0,33,11,t*.21+j*Math.PI/4,0,Math.PI*2);ctx.stroke();
    }
    ctx.globalAlpha=1;ctx.fillStyle=paper;ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  function title(shot,t){
    const opening=shot.layout==='opening',x=.066*W;
    shade(0,0,W,H,false,[[0,dark],[.32,dark],[.58,'#040b1400']]);
    ctx.save();
    const appear=ease(t/.66);
    ctx.globalAlpha=.48+.52*appear;
    ctx.translate(0,(1-appear)*18*unit);
    mark(x+34*unit,.318*H,t);
    letter(shot.credit.toUpperCase(),x+94*unit,.326*H,24,mono,gold,W*.39,2.6);
    letter('Genesis',x-6*unit,.564*H,222,roman,paper,W*.455,-7);
    letter(shot.line,x,.645*H,51,roman,paper,W*.438,0,'left',true);
    if(!opening)letter('coherence.greenloom.org/genesis/',x,.748*H,33,mono,cool,W*.438,.35);
    ctx.restore();
    if(!opening){
      ctx.fillStyle='rgba(4,11,20,'+(1-ease((shot.seconds-t)/.5))+')';
      ctx.fillRect(0,0,W,H);
    }
  }
  function caption(shot,t){
    const x=W*.055;
    if(shot.layout==='field')shade(0,H*.58,W,H*.42,true,[[0,'#040b1400'],[.63,'#040b14d9'],[1,dark]]);
    ctx.save();
    const entrance=ease(t/.36);
    ctx.globalAlpha=(.45+.55*entrance)*(.58+.42*ease((shot.seconds-t)/.17));
    ctx.translate(0,(1-entrance)*13*unit);
    const y=.858*H;
    ctx.fillStyle=gold;ctx.fillRect(x,y-8*unit,43*unit,2*unit);
    letter(shot.credit.toUpperCase(),x+63*unit,y,27,mono,gold,W*.845,2.8);
    const [before,after]=shot.line.split(shot.italic);
    let position=x;
    for(const [j,text] of [before,shot.italic,after].entries()){
      letter(text,position,.948*H,84,roman,paper,W*.88,-1.3,'left',j===1);
      position+=ctx.measureText(text).width;
    }
    ctx.restore();
  }
  function labels(shot,tick,box){
    const {row}=shot,margin=W*.039;
    if(shot.labels){
      const split=box.w+box.gap;
      shot.labels.forEach((label,i)=>{
        const x=split*i+margin,y=box.y*.65;
        letter((i?'B':'A')+'    '+label,x,y,29,sans,i?gold:cool,box.w-margin*2);
      });
    }
    const bottom=box.y+box.h;
    ctx.fillStyle='#26404c';ctx.fillRect(0,bottom,W,unit);
    letter(('Genesis   /   '+shot.lab+'   /   '+shot.kind).toUpperCase(),margin,bottom+H*.052,21,mono,gold,W*.56,2.4);
    letter(shot.title,margin,bottom+H*.123,57,roman,paper,W*.575,-.7);
    letter(shot.view,W-margin,bottom+H*.066,29,sans,paper,W*.31,0,'right');
    letter((shot.initial??'SEED '+row.trial.seed)+'   /   TICK '+tick,W-margin,bottom+H*.119,23,mono,cool,W*.31,1.8,'right');
  }
  let current=null,continuation=null;
  window.prepareShot=async shot=>{
    current?.release();
    const {row,layout}=shot,view=row.view,ins=await ready(row.trial.scene);
    const paired=!!row.reference,clip=layout==='clip',bookend=layout==='opening'||layout==='closing';
    const gap=paired&&!clean?Math.max(1,Math.round(2*unit)):0,top=paired&&!clean?Math.round(.08*H):0;
    const height=H-top-Math.round(H*(clean?0:clip?.16:layout==='plate'?.19:0));
    const width=paired?Math.floor((W-gap)/2):!clean&&bookend?Math.round(W*.8):W;
    const box={x:bookend&&!clean?Math.round(W*.297):0,y:top,w:width,h:height,gap};
    const dpr=Math.max(1,Math.min(2,W/1100,H/610));
    const renderer=ins.renderers?.[view]||ins.renderer;
    const tapes=paired?[row.reference,row.trial]:[row.trial];
    const history=JSON.stringify(tapes),reuse=continuation?.history===history;
    const runs=reuse?continuation.runs:tapes.map(tape=>new Trial(ins,tape,{defer:true,bytes:0}));
    // Keep the continuous journey alive while independent inserts run.
    if(ins.id==='origin')continuation={history,runs};
    const slots=runs.map(()=>{
      const canvas=document.createElement('canvas');
      document.body.append(canvas);
      return {canvas,surface:renderer(canvas)};
    });
    function release(){
      for(const {surface,canvas} of slots){surface.destroy?.();canvas.remove();}
    }
    function draw(n){
      const tick=shot.ticks[n],t=n/fps,u=n/Math.max(1,shot.frames-1);
      let camera=row.camera;
      if(shot.move){
        const {from,to,push}=shot.move;
        const [zoom,yaw,pitch]=from.map((a,i)=>a+(to[i]-a)*ease(u));
        camera={zoom:zoom+push*Math.sin(u*Math.PI),yaw,pitch};
      }
      for(const run of runs)run.seek(tick);
      const extent=ins.frameExtent?.(runs);
      ctx.fillStyle=dark;ctx.fillRect(0,0,W,H);
      for(const [i,{surface,canvas}] of slots.entries()){
        const run=runs[i];
        surface.draw(run.state,run.params,{width:width/dpr,height:height/dpr,dpr,view,tick,
          playing:false,reduce:false,now:1000*(shot.firstFrame+n)/fps,...camera,selected:run.state.selected,extent});
        ctx.drawImage(canvas,box.x+i*(width+gap),top,width,height);
      }
      if(!clean){
        if(clip)labels(shot,tick,box);
        else if(bookend)title(shot,t);
        else caption(shot,t);
      }
      const tones=audio==='silent'?[]:runs.map(run=>ins.sound?.(run.state,run.params)||[]);
      return {png:film.toDataURL('image/png').split(',')[1],tones};
    }
    current={draw,release};
    return {box,dpr,renderer:ins.renderers?.[view]?'renderers.'+view:'renderer'};
  };
  window.capture=n=>current.draw(n);
}

// The optional trailer score is original incidental music, separate from
// each instrument's own sonification. A voiced chord and a glass figure
// per cut, in MIDI note numbers. There are no prerecorded samples.
const score=[
  [40,52,59,66,71],[36,52,55,64,67],[43,50,59,62,69],[38,50,57,64,69],
  [40,47,55,62,66],[36,48,55,62,64],[43,50,59,62,71],[38,50,57,64,69],
  [33,48,55,60,64],[36,48,55,59,67],[40,47,54,59,64]
];
// [fraction through shot, MIDI key, strength]. The third motif returns in
// the garden, timed to the sun, the rain, the valve and the revealed need.
const motif=[
  [[.09,76,1],[.54,71,.56]],
  [[.06,72,1],[.31,67,.65],[.56,76,.86],[.81,71,.53]],
  [[0,67,.75],[.16,71,.6],[.32,74,.8],[.47,81,.92],[.63,79,.74],[.78,74,.55]],
  [[0,62,1],[.18,69,.68],[.36,74,.56],[.54,76,.88],[.72,81,.52]],
  [[.02,59,.94],[.4,66,.47],[.78,71,.43]],
  [[.04,60,1],[.22,67,.73],[.4,72,.5],[.49,74,.68],[.58,76,.82],[.76,79,.68]],
  [[.05,74,.74],[.15,79,.6],[.25,83,.78],[.45,81,.71],[.55,79,.56],[.65,74,.63],[.8,71,.34]],
  [[.04,69,.83],[.22,76,.76],[.49,76,.86],[.67,69,.71]],
  [[.09,64,.73],[.24,69,.54],[.39,72,.65],[.54,76,.73],[.69,79,.75]],
  [[.01,79,.82],[.24,74,.76],[.3,71,.52],[.36,67,.48],[.58,67,.89],[.66,74,.73],[.77,76,1]],
  [[.03,76,.85],[.28,71,.49],[.52,64,.55]]
];
const tau=2*Math.PI,note=midi=>440*2**((midi-69)/12);
function soundtrack(settings,timeline){
  const {fps}=settings,music=settings.audio==='score + tones';
  const smoothed=seconds=>1-Math.exp(-1/(sampleRate*seconds));
  const pitch=smoothed(.028),level=smoothed(.044),pan=smoothed(.07);
  const delayL=new Float32Array(15851),delayR=new Float32Array(20173);
  let fingers=[],voices=[],cut=-1;
  function arrange(index,at,span){
    const chord=score[index];
    const accent=[.48,.72,1.12,.86,1.23,.92,.7,.55,.85,1.05,.62][index];
    const pad=chord.map((key,i)=>({start:at+.066*i,hz:note(key),volume:accent*(i===0?.118:.045),
      stereo:[0,-.34,.45,-.7,.63][i],attack:i===0?.13:.53,length:span*.67,tail:.95}));
    const glass=motif[index].map(([u,key,level],j)=>({start:at+u*span,hz:note(key),
      volume:.079*level,stereo:[-.43,.36,-.55,.48][j%4],attack:.006,length:0,tail:.72}));
    const low={start:at,hz:note(chord[0]-12),volume:.084*accent,stereo:0,attack:.018,length:0,tail:.62};
    fingers=[...fingers.filter(v=>v.start+v.length+v.tail*7>at),...pad,...glass,low];
  }
  function render(index,frame,sides){
    const shot=timeline.shots[index];
    if(cut!==index){
      cut=index;voices=[];
      if(music)arrange(index,shot.firstFrame/fps,shot.seconds);
    }
    const a=Math.round(frame*sampleRate/fps),b=Math.round((frame+1)*sampleRate/fps);
    const output=new Float32Array((b-a)*2);
    // Same nine sine voices and time constants as stage.js. Split sound
    // is biased towards the corresponding half of the screen.
    const targets=sides.flatMap((samples,i)=>Array.from({length:9},(_,j)=>{
      const v=samples[j];
      return {hz:v?Math.min(900,Math.max(60,v.hz)):0,gain:v?.level>0?.062*Math.min(v.level,1)/Math.sqrt(samples.length):0,
        pan:((v?.pan||0)+(sides.length===2?i*2-1:0))/sides.length};
    }));
    if(!voices.length)voices=targets.map(v=>({hz:v.hz||440,gain:0,pan:v.pan,angle:0}));
    for(let k=a;k<b;k++){
      const t=k/sampleRate,local=t-shot.firstFrame/fps;
      const fade=Math.min(1,local/.036,(shot.seconds-local)/.076);
      let left=0,right=0;
      for(let i=0;i<voices.length;i++){
        const v=voices[i],goal=targets[i];
        if(goal.hz)v.hz+=(goal.hz-v.hz)*pitch;
        v.gain+=(goal.gain-v.gain)*level;
        v.pan+=(goal.pan-v.pan)*pan;
        v.angle+=tau*v.hz/sampleRate;
        const x=Math.sin(v.angle)*v.gain*fade*(music?.53:2.1)/Math.sqrt(sides.length);
        left+=x*Math.cos((1+v.pan)*Math.PI/4);right+=x*Math.sin((1+v.pan)*Math.PI/4);
      }
      if(music){
        let l=0,r=0;
        for(const v of fingers){
          const dt=t-v.start;
          if(dt<=0)continue;
          const env=v.volume*(1-Math.exp(-dt/v.attack))*Math.exp(-Math.max(0,dt-v.length)/v.tail);
          const p=tau*v.hz*dt;
          const sound=v.length?env*(.76*Math.sin(p)+.24*Math.sin(p*1.003)+.16*Math.sin(p*2.001)+.1*Math.sin(p*3.002))
            :env*(Math.sin(p)+.24*Math.sin(p*2.007)+Math.exp(-dt*7)*(.48*Math.sin(p*3.02)+.12*Math.sin(p*5.96)));
          l+=sound*(1-v.stereo);r+=sound*(1+v.stereo);
        }
        const i=k%delayL.length,j=k%delayR.length;
        l+=delayR[j];r+=delayL[i];
        delayL[i]=l*.28;delayR[j]=r*.32;
        const close=Math.min(1,(timeline.seconds-t)/1.36);
        left+=l*close;right+=r*close;
      }
      output[(k-a)*2]=left*(music?1.7:1);output[(k-a)*2+1]=right*(music?1.7:1);
    }
    return Buffer.from(output.buffer);
  }
  return render;
}

const sha=data=>createHash('sha256').update(data).digest('hex');
async function digest(path){
  const hash=createHash('sha256');
  for await(const chunk of fs.createReadStream(path))hash.update(chunk);
  return hash.digest('hex');
}
const version=bin=>execFileSync(bin,['-version'],{encoding:'utf8'}).split('\n')[0];
function videoPipe(path,settings){
  const sound=settings.audio!=='silent';
  const args=['-hide_banner','-loglevel','error','-n','-f','image2pipe','-probesize','32',
    '-framerate',String(settings.fps),'-vcodec','png','-i','pipe:0'];
  if(sound)args.push('-f','f32le','-ar',String(sampleRate),'-ac','2','-probesize','32','-i','pipe:3',
    '-c:a','aac','-b:a','224k');
  args.push('-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p',
    '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709','-colorspace','bt709',
    '-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-metadata','title=Genesis',path);
  const ff=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit',sound?'pipe':'ignore']});
  const video=ff.stdin,audio=ff.stdio[3];
  let failure;
  for(const stream of [video,audio])stream?.on('error',e=>{failure=e;});
  const done=once(ff,'close');
  return {
    async write(png,pcm){
      if(failure)throw failure;
      if(ff.exitCode!==null||video.destroyed)throw Error('FFmpeg stopped before the end of the film.');
      audio?.write(pcm);
      if(!video.write(Buffer.from(png,'base64')))await once(video,'drain');
    },
    async finish(){
      video.end();audio?.end();
      const [code]=await done;
      if(failure)throw failure;
      requireThat(code===0,'FFmpeg could not write the film.');
    },
    stop(){if(ff.exitCode===null)ff.kill();}
  };
}
function probe(path,settings,timeline){
  const data=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
    'stream=codec_name,width,height,avg_frame_rate,pix_fmt,nb_frames,duration,channels,sample_rate:format=duration',
    '-of','json',path],{encoding:'utf8'}));
  const [video,audio]=data.streams;
  requireThat(video.codec_name==='h264'&&video.pix_fmt==='yuv420p'&&video.width===settings.width&&
    video.height===settings.height&&Number(video.nb_frames)===timeline.frames&&
    Math.abs(Number(video.duration)-timeline.seconds)<.001,'Unexpected video stream.');
  if(settings.audio!=='silent')requireThat(audio?.codec_name==='aac'&&audio.channels===2&&
    +audio.sample_rate===sampleRate&&Math.abs(+audio.duration-timeline.seconds)<.03,'Unexpected audio stream.');
  return data;
}
async function main(){
  const options=argumentsForFilm(),{mode,v,settings}=options,timeline=plan(options);
  const name=mode==='trailer'?'Genesis':timeline.shots[0].row.trial.scene;
  const out=resolve(v.out||join(site,'qa/artifacts/genesis-film',name+'.mp4'));
  requireThat(extname(out).toLowerCase()==='.mp4','Choose a .mp4 file.');
  const stem=out.slice(0,-4),cue=stem+'.cues.json',check=stem+'.sha256';
  for(const file of [out,cue,check])requireThat(!fs.existsSync(file),'Output already exists. Choose a fresh --out path.');
  const versions={node:process.version,ffmpeg:version('ffmpeg'),ffprobe:version('ffprobe')};
  const sources={'scripts/genesis_film.mjs':sha(fs.readFileSync(here))};
  for(const file of ['qa/lib/browser.mjs','src/js/genesis/pairs.js','src/js/genesis/walks.js']){
    sources[file]=sha(fs.readFileSync(join(site,file)));
  }
  fs.mkdirSync(dirname(out),{recursive:true});
  const {browser}=await launchBrowser();
  const mix=settings.audio==='silent'?null:soundtrack(settings,timeline);
  let pipe;
  try {
    versions.chrome=await browser.version();
    const page=await camera(browser,settings,sources);
    pipe=videoPipe(out,settings);
    for(const [i,shot] of timeline.shots.entries()){
      console.log('Shot',i+1,'/',timeline.shots.length,'·',shot.title,'·',shot.view,'· ticks',shot.from,'to',shot.to);
      shot.surface=await page.evaluate(s=>window.prepareShot(s),shot);
      for(let n=0;n<shot.frames;n++){
        const {png,tones}=await page.evaluate(i=>window.capture(i),n);
        await pipe.write(png,mix?.(i,shot.firstFrame+n,tones));
      }
    }
    await pipe.finish();
  } finally {pipe?.stop();await browser.close();}
  const media=probe(out,settings,timeline),videoHash=await digest(out);
  const sheet={format:'genesis.film/1',mode,settings,...timeline,media,videoSha256:videoHash,
    provenance:{versions,sources,frames:'Zero-based. Each shot lists the actual displayed ticks, including holds. Cuts are instantaneous.',
      motion:'Linear interpolation of camera components after smoothstep, plus push × sin(pi × fraction) on zoom. No interpolation of trial states.',
      audio:settings.audio==='silent'?null:{sampleRate,tones:'Per-frame instrument sound(state,params). Up to nine smoothed sine voices per trial.',
        score:settings.audio==='score + tones'?{description:'Original incidental score, independent of measurements.',chords:score,motif}:null}}};
  const json=JSON.stringify(sheet,null,2)+'\n';
  fs.writeFileSync(cue,json,{flag:'wx'});
  fs.writeFileSync(check,videoHash+'  '+basename(out)+'\n'+sha(json)+'  '+basename(cue)+'\n',{flag:'wx'});
  console.log('Verified',timeline.frames,'frames ·',timeline.seconds,'seconds · SHA-256',videoHash);
  console.log(out);
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
