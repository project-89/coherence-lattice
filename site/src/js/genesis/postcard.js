// Animated WebP with a private ancillary chunk. Each animation frame uses
// the browser's own opaque still-image encoder. GNS1 contains a public
// trial, not a screenshot's pixels or an executable script. Re-encoding
// the image on social media may discard metadata. Keep the original.
import {Trial} from './engine.js';
import {kinds} from './atlas.js';
import {comparisons} from './pairs.js';

const text=new TextEncoder(),read=new TextDecoder();
const little=(n,b=4)=>Uint8Array.from({length:b},(_,i)=>(n>>>(8*i))&255);
const word=(u,j)=>new DataView(u.buffer,u.byteOffset+j,4).getUint32(0,true);
const chunk=(key,...args)=>{
  const data=new Blob(args);
  return new Blob([key,little(data.size),data,data.size%2?little(0,1):'']);
};
function* chunks(bytes){
  if(read.decode(bytes.subarray(0,4))!=='RIFF'||read.decode(bytes.subarray(8,12))!=='WEBP')
    throw Error('Choose an original Genesis WebP.');
  for(let i=12;i+8<=bytes.length;){
    const key=read.decode(bytes.subarray(i,i+4)),n=word(bytes,i+4);
    if(i+8+n>bytes.length)throw Error('This picture is incomplete.');
    yield {key,data:bytes.subarray(i+8,i+8+n)};
    i+=8+n+n%2;
  }
}
function still(bytes){
  for(const {key,data} of chunks(bytes))if(key==='VP8 '||key==='VP8L')return chunk(key,data);
  throw Error('The browser could not encode a WebP frame.');
}
export function unpackCard(bytes){
  for(const {key,data} of chunks(bytes))if(key==='GNS1'){
    const card=JSON.parse(read.decode(data));
    if(card?.schema==='genesis.card/1'&&card.recipe?.trial)return card;
  }
  throw Error('No replay found in this picture. Try the original Genesis WebP or a trial JSON.');
}

export function publicTrial(s){
  const {format,trial,reference,view,camera,pair,fingerprint}=s.record(s.instrument.title);
  return {format,trial,reference,view,camera,pair,fingerprint,notes:''};
}

export function schedule(from,to,frames,limit=50000){
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<0||to<=from||to>limit)
    throw Error('Choose increasing whole ticks between 0 and '+limit+'.');
  if(!Number.isSafeInteger(frames)||frames<2||frames>120)
    throw Error('Choose 2 to 120 frames.');
  const n=Math.min(frames,to-from+1);
  return Array.from({length:n},(_,j)=>from+Math.round((to-from)*j/(n-1)));
}

export function animate(card,images){
  const {width,height,delay,ticks}=card;
  if(images.length!==ticks.length)throw Error('Missing frames.');
  const dims=new Blob([little(width-1,3),little(height-1,3)]);
  const head=chunk('VP8X',little(2),dims);
  const loop=chunk('ANIM',new Uint8Array(6));
  const frames=images.map(image=>chunk('ANMF',new Uint8Array(6),dims,little(delay,3),little(2,1),still(image)));
  const body=new Blob(['WEBP',head,loop,...frames,chunk('GNS1',text.encode(JSON.stringify(card)))]);
  return new Blob(['RIFF',little(body.size),body],{type:'image/webp'});
}

async function encode(canvas){
  const blob=await new Promise(done=>canvas.toBlob(done,'image/webp',.9));
  if(blob?.type!=='image/webp')throw Error('This browser cannot write WebP. Save an image and a trial JSON here instead.');
  return new Uint8Array(await blob.arrayBuffer());
}

function viewAt(view,run){
  if(run.instrument.id!=='origin')return view;
  const s=run.state;
  if(view==='estuary'&&!s.estuary)return 'light';
  if(!s.lens&&['lens','future'].includes(view))return 'light';
  if(!s.ear&&['sectors','trace'].includes(view))return 'light';
  return view;
}

function surface(i){
  let canvas,paint,factory;
  function release(){paint?.destroy?.();canvas?.remove();}
  return {
    frame(run,info){
      const view=viewAt(info.view,run);
      const make=i.renderers?.[view]||i.renderer;
      if(make!==factory){
        release();
        factory=make;
        canvas=document.createElement('canvas');
        paint=make(canvas);
      }
      paint.draw(run.state,run.params,{...info,view,selected:run.state.selected});
      return canvas;
    },
    release
  };
}

function drawFrame(canvas,take,tick,runs,slots){
  const i=runs[0].instrument,{width,height,recipe}=take;
  const w=width/runs.length,h=height-76;
  const g=canvas.getContext('2d',{alpha:false});
  g.fillStyle='#040b14';g.fillRect(0,0,width,height);
  g.font='14px "IBM Plex Mono",monospace';
  const extent=i.frameExtent?.(runs);
  const pair=comparisons[recipe.pair];
  for(const [j,run] of runs.entries()){
    const x=w*j;
    const image=slots[j].frame(run,{width:w,height:h,dpr:1,playing:false,reduce:true,
      view:recipe.view,tick,now:0,...recipe.camera,extent});
    g.drawImage(image,x,0,w,h);
    if(runs.length===2){
      const label=(j?'B':'A')+(pair?'   '+pair.labels[j]:'');
      g.fillStyle='#030b18c4';g.fillRect(x+12,10,g.measureText(label).width+28,30);
      g.fillStyle=j?'#8ae7dc':'#ffce84';g.fillText(label,x+25,30,w-50);
    }
  }
  g.fillStyle='#23343b';g.fillRect(0,h,width,1);
  g.fillStyle='#f2ead8';g.font='420 27px "Newsreader Variable", Georgia, serif';
  g.fillText(i.title,25,h+34,width-280);
  g.font='13px "IBM Plex Mono",monospace';g.fillStyle='#b0becb';
  g.fillText(kinds[i.kind]+'   /   '+recipe.view+'   /   tick '+tick,25,h+57,width-280);
  g.textAlign='right';g.fillStyle='#f8cf89';g.fillText('GENESIS    /    COHERENCE LATTICE',width-24,h+45,240);
  g.textAlign='left';
}

export async function makeCard(s,from,to,frames,{signal,progress}={}){
  const i=s.instrument;
  const ticks=schedule(from,to,frames,i.end??50000);
  const recipe=publicTrial(s);
  const tapes=[recipe.reference,recipe.trial].filter(Boolean);
  // The receiver can scrub either way. Keep the original scheduled inputs,
  // including any interventions that occur after the exported interval.
  for(const tape of tapes){
    tape.cursor=from;
    tape.horizon=Math.max(tape.horizon,to);
  }
  const runs=tapes.map(t=>new Trial(i,t,{defer:true,bytes:0}));
  const slots=runs.map(()=>surface(i));
  const delay=Math.max(42,Math.min(1000,Math.round(5200/ticks.length)));
  const card={schema:'genesis.card/1',width:960,height:540,delay,ticks,recipe};
  const output=document.createElement('canvas');
  output.width=card.width;output.height=card.height;
  const images=[];
  try {
    await document.fonts.ready;
    for(const tick of ticks){
      if(signal?.aborted)return null;
      for(const run of runs)if(!await run.travel(tick,{signal}))return null;
      drawFrame(output,card,tick,runs,slots);
      images.push(await encode(output));
      progress?.(images.length,ticks.length);
    }
    return signal?.aborted?null:animate(card,images);
  } finally {
    for(const slot of slots)slot.release();
  }
}
