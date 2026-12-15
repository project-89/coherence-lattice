import test from 'node:test';
import { lerpColor } from '../src/js/common.js';
import assert from 'node:assert/strict';
import { turn, chance, climb, transfer } from '../src/js/curriculum/maths-model.js';
import { winding, torusLoop } from '../src/js/curriculum/topology-manifolds/loops.js';
import { comparison, N } from '../src/js/curriculum/sound-workshop/wave-field.js';
import { spectrum, N12, BRIDGE, CLUSTER_EDGES } from '../src/js/curriculum/graphs-spectra/network.js';

const near=(x,y,eps=1e-12)=>assert.ok(Math.abs(x-y)<eps,`${x} differs from ${y}`);

test('the complex-number diagram multiplies by i and preserves length under rotation',()=>{
  const z=[2,1], a=turn(z,90), b=turn(a,90);
  near(a[0],-1); near(a[1],2); near(b[0],-2); near(b[1],-1);
  for(let deg=-180;deg<=180;deg++){
    near(Math.hypot(...turn(z,deg)),Math.sqrt(5));
    near(Math.hypot(...turn(z,deg,0.5)),Math.sqrt(5)/2);
  }
});

test('ten guesses have an exact tail, with an independent control for multiple looks',()=>{
  const {distribution,p,any}=chance(8,20);
  const counts=Array(11).fill(0);
  for(let n=0;n<1024;n++)counts[n.toString(2).replaceAll('0','').length]++;
  assert.deepEqual(distribution,counts.map(x=>x/1024));
  near(p,56/1024);
  near(any,1-((1024-56)/1024)**20);
  near(chance(10,1).any,1/1024);
  near(chance(0,1).any,1);
});

test('a local gradient can overshoot a peak',()=>{
  assert.deepEqual(climb(.5,1).at(-1),[0,4]);
  for (const rate of [0,.25,1,1.2]) climb(rate,5).forEach(([x,f],n)=>{
    near(x,-1.5*(1-2*rate)**n);
    near(f,4-x*x);
  });
});

test('changing the test criterion leaves learning and physical motion intact',()=>{
  for (const count of [0,1,5,12]) for (const relation of [1,-1]) for(let deg=0;deg<=180;deg+=5){
    const a=transfer(count,deg,relation,1),b=transfer(count,deg,relation,-1);
    near(a[0].bond,relation*(1-0.75**count));
    a.forEach(({bond,next,score},i)=>{
      assert.equal(b[i].bond,bond);
      assert.equal(b[i].next,next);
      near(b[i].score,-score);
    });
    assert.ok(a[1].score>=a[0].score-1e-12 && b[2].score>=b[0].score-1e-12);
  }
});

test('a winding needs a closed path avoiding the hole, including between samples',()=>{
  const loop=[[2,0],[0,-2],[-2,0],[0,2]].map(([x,y])=>({x,y}));
  const count=p=>winding(p,0,0,1,true);
  assert.equal(count(loop),1);
  assert.equal(count(loop.toReversed()),-1);
  assert.equal(count([...loop,...loop]),2);
  assert.equal(count([...loop,...loop.toReversed()]),0);
  assert.equal(count(loop.slice(0,3)),null);
  assert.equal(count([loop[0],loop[2],loop[3]]),null);
  assert.equal(count(loop.map(p=>({...p,x:p.x+5}))),0);
});

test('torus paths can close with zero, one or several turns',()=>{
  const close = (x,y) => torusLoop([{x:0,y:0},{x:44,y:88},{x,y}],300,300,24);
  assert.deepEqual(close(0,0),[0,0]);
  assert.deepEqual(close(301,1),[1,0]);
  assert.deepEqual(close(-600,-300),[-2,1]);
  assert.equal(close(192,100),null);
});

test('two drives start at rest, use the same clock and retain the same fixed boundaries',()=>{
  const {pair,step}=comparison();
  const totals=[0,0];
  for(const run of pair)assert.ok(run.field.u.every(x=>x===0));
  for(let t=1;t<=240;t++){
    step();
    assert.equal(pair[0].field.t,pair[1].field.t);
    pair.forEach(({field,history},i)=>{
      totals[i]+=field.u.reduce((sum,x)=>sum+x*x,0);
      near(history.at(-1),Math.sqrt(totals[i]/(t*N*N)),1e-9);
      for(let j=0;j<N;j++)for(const k of [j,N*N-1-j,j*N,(j+1)*N-1])assert.equal(field.u[k],0);
    });
  }
  assert.ok(totals[0]>totals[1]);
  step();
  assert.deepEqual(pair.map(x=>x.history.length),[240,240]);
});

test('a bridge controls the second eigenvalue and its mode satisfies the actual graph equation',()=>{
  let last=0;
  for(let i=0;i<=100;i++){
    const edges=[...CLUSTER_EDGES,[...BRIDGE,i/100]];
    const modes=spectrum(edges,N12,3);
    assert.equal(modes[0].lam,0);
    if(i===0)assert.equal(modes[1].lam,0);
    else assert.ok(modes[1].lam>last);
    last=modes[1].lam;
    for(const {lam,v} of modes){
      near(Math.hypot(...v),1);
      const residual=v.map(x=>-lam*x);
      for(const [a,b,w=1] of edges){
        const force=w*(v[a]-v[b]);
        residual[a]+=force; residual[b]-=force;
      }
      near(Math.hypot(...residual),0,1e-10);
    }
  }
});

test('the two signs in a graph retain distinct colours with either palette format',()=>{
  assert.equal(lerpColor('#000','#ffffff',0.5),'rgb(128,128,128)');
  assert.equal(lerpColor('rgb(20,30,0)','#0D6168',1),'rgb(13,97,104)');
  assert.equal(lerpColor('#5C646E','#B45309',1),'rgb(180,83,9)');
});

import {advancePair,advanceRing,clockRates,ringState,bondRate} from '../src/js/curriculum/clock-model.js';

test('a gap responds to both signed pulls, even at a dial crossing',()=>{
  for(const initial of [-Math.PI,-1,0,.5,Math.PI,7])for(const k of [0,.1,.8,1.2]){
    const p={a:6,b:6+initial,k,lead:.8,adapt:true};
    const r=clockRates(p);
    near(r.b-r.a,.8-2*k*Math.sin(initial));
    near(r.b+r.a,3.8);
    near(r.change,clockRates({...p,a:p.a+3,b:p.b+3}).change);
    const old=r.gap;
    advancePair(p);
    near(p.b-p.a,old+.01*r.change);
    near(p.k,k+.01*bondRate(k,old));
  }
});

test('matched pair holds a 30 degree gap in the fixed control and changes it under CLR',()=>{
  const p={a:0,b:Math.PI/6,k:.8,lead:.8,adapt:true};
  const fixed={...p,adapt:false},half={...p};
  near(clockRates(p).change,0);
  for(let i=0;i<400;i++){
    advancePair(p);advancePair(fixed);
    advancePair(half,.005);advancePair(half,.005);
    near(fixed.b-fixed.a,Math.PI/6,1e-11);
  }
  near(fixed.k,.8);
  assert.ok(p.k>1.1 && p.b-p.a<.4);
  near(p.b-p.a,half.b-half.a,1e-3);
  near(p.k,half.k,1e-3);
  near(bondRate(0,0),0);
  // Independent angular quadrature checks the Bessel response used by the live rule.
  let mass=0,mean=0;
  for(let i=0;i<128;i++){
    const c=Math.cos(2*Math.PI*i/128),weight=Math.exp(.8*c);
    mass+=weight;mean+=weight*c;
  }
  near(bondRate(.8,Math.PI/6),.65*(Math.cos(Math.PI/6)*mean/mass-.2),1e-7);
});

test('a nudge initially changes only incident bonds and neighbouring velocities',()=>{
  const a=ringState(),b=ringState();
  b.phase[0]+=Math.PI/2;
  const before=b.phase.reduce((x,y)=>x+y,0), drift=b.base.reduce((x,y)=>x+y,0);
  advanceRing(a);advanceRing(b);
  near(b.phase.reduce((x,y)=>x+y,0),before+.01*drift);
  assert.deepEqual(b.k.flatMap((v,i)=>v!==a.k[i]?[i]:[]),[0,11]);
  assert.deepEqual(b.phase.flatMap((v,i)=>v!==a.phase[i]?[i]:[]),[0,1,11]);
  for(let step=0;step<6000;step++)advanceRing(b);
  assert.ok(b.phase.every(Number.isFinite));
  assert.ok(b.k.every(k=>k>0&&k<4));
});
