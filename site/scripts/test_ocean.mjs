import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import katex from 'katex';
import {ocean,advance,disturb,inspect,setSpread,angularSpeed,departures,stepSize,wrap,scales} from '../src/js/physics/ocean-model.js';
import {winding} from '../src/js/physics/universe-model.js';
import {render} from '../src/js/physics/ocean-draw.js';

const near=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,a+' versus '+b);
const sum=a=>a.reduce((x,y)=>x+y,0);

test('a single disturbance reaches only the local neighbourhood on its first step',()=>{
  const n=64,a=ocean({n,scene:'level'}),b=ocean({n,scene:'level'});
  const i=n*23+41;
  assert.equal(disturb(a,i),1);
  advance(a);advance(b);
  const changed=[...a.live.phase.keys()].filter(j=>a.live.phase[j]!==b.live.phase[j]);
  assert.deepEqual(changed,[i-n,i-1,i,i+1,i+n]);
  assert.equal(departures(a,a.live),5);assert.equal(departures(b,b.live),0);
  assert.deepEqual(a.live.phase,a.fixed.phase);
  assert.notDeepEqual(a.live.east,a.fixed.east);
  advance(a);assert.notDeepEqual(a.live.phase,a.fixed.phase);
});

test('the corner has exactly two links, with no ghost wrap to a neighbouring row',()=>{
  const n=64,a=ocean({n,scene:'level'}),b=ocean({n,scene:'level'});
  disturb(a,n-1);advance(a);advance(b);
  assert.deepEqual([...a.live.phase.keys()].filter(j=>a.live.phase[j]!==b.live.phase[j]),[n-2,n-1,2*n-1]);
  assert.equal(inspect(a.live,n-1).other,n-2);
});

test('both copies receive the same compact pulse, including clipped edge brushes and speed changes',()=>{
  const p=ocean({n:64});
  advance(p);advance(p);
  const a=p.live.phase.slice(),b=p.fixed.phase.slice();
  const count=disturb(p,0,3);
  assert.equal(count,9);
  for(let i=0;i<a.length;i++)near(p.live.phase[i]-a[i],p.fixed.phase[i]-b[i]);
  near(p.live.phase[0]-a[0],2.45);near(p.live.phase[3]-a[3],0);
  setSpread(p,1.1);assert.deepEqual(p.live.speed,p.fixed.speed);
  assert.ok(p.live.speed.every(x=>x>0));
});

test('the link update matches direct circular quadrature and the audible speed predicts the actual next step',()=>{
  const strength=2.1234,p=ocean({n:64,scene:'scatter',strength}),f=p.live;
  const k=23*64+9, edge=inspect(f,k), before=f.phase.slice();
  const speeds=before.map((_,i)=>angularSpeed(f,i));
  let n=0,d=0;
  for(let j=0;j<2048;j++){
    const q=Math.cos(2*Math.PI*j/2048),w=Math.exp(strength*q);
    n+=q*w;d+=w;
  }
  near(edge.drift,.65*(n/d*Math.cos(edge.gap)-.25*strength),3e-8);
  advance(p);
  near(f.east[k],strength+stepSize*edge.drift);
  near(p.fixed.east[k],strength);
  for(let j=0;j<before.length;j++)near(f.phase[j]-before[j],stepSize*speeds[j]);
  near(sum(f.phase)-sum(before),stepSize*sum(f.speed),1e-8);
  near(wrap(.11+12*Math.PI),.11);
});

test('vortex initialisation contains one winding of each sign, and every site of each available scale advances',()=>{
  for(const n of scales) {
    const p=ocean({n,scene:'twins'});
    const a=p.live.phase.slice();
    const charges=a.map((_,i)=>winding(p.live,i)).filter(Boolean);
    assert.deepEqual([...charges].sort(),[-1,1]);
    assert.equal(a.length,n*n);
    advance(p);
    assert.ok(p.live.phase.every((v,i)=>Number.isFinite(v)&&v!==a[i]));
    assert.deepEqual(p.live.phase,p.fixed.phase);
  }
});

test('rendering submits every site to a mobile-size overview and does not perturb the solver',()=>{
  const original=globalThis.document;
  const ratio=globalThis.devicePixelRatio;
  const c={createRadialGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
    drawImage(){},fillRect(){},putImageData(){}};
  const make=()=>({getContext:()=>c,getBoundingClientRect:()=>({width:320,height:420})});
  try {
    globalThis.document={createElement:make};globalThis.devicePixelRatio=1;
    const scene=render(make());
    for(const n of [64,512,768]){
      const p=ocean({n}),before=p.live.phase.slice();
      for(const arm of ['live','fixed','difference'])assert.equal(scene.draw(p,{arm}),n*n);
      assert.deepEqual(p.live.phase,before);
      assert.equal(p.live.ticks,0);
    }
  } finally {
    if(original===undefined)delete globalThis.document;else globalThis.document=original;
    if(ratio===undefined)delete globalThis.devicePixelRatio;else globalThis.devicePixelRatio=ratio;
  }
});

test('the guide, instrument, clickable symbols and equations agree',()=>{
  const file=name=>fs.readFileSync(new URL('../src/physics/ocean/'+name,import.meta.url),'utf8');
  const lab=file('lab.html'),symbols=JSON.parse(file('symbols.json')),guide=JSON.parse(file('guide.json'));
  const keys=[...lab.matchAll(/symbol=(ocean_\w+)/g)].map(x=>x[1]);
  assert.deepEqual(keys.sort(),Object.keys(symbols).sort());
  assert.ok(lab.includes(guide.title.replace('ocean','<em>ocean</em>')));
  for(const [,link] of guide.links)assert.ok(lab.includes('{{ROOT}}'+link));
  for(const [,math] of lab.matchAll(/\$\$([\s\S]*?)\$\$/g))
    katex.renderToString(math,{throwOnError:true,trust:true,strict:false});
});
