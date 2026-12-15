import test from 'node:test';
import assert from 'node:assert/strict';
import {Trial} from '../src/js/genesis/engine.js';
import {walks,makeRecipe} from '../src/js/genesis/walks.js';
import pool from '../src/js/genesis/life/tidepool.js';
import {centre,circulation,linkDistance,predictions} from '../src/js/genesis/life/wake.js';
import {W,H,feeler,period,wave} from '../src/js/genesis/life/pool.js';
import {DT,field,wrap} from '../src/js/genesis/world/field.js';

const close=(a,b,e=1e-13)=>assert(Math.abs(a-b)<=e,a+' ≠ '+b);
const after=(index,cursor=0,seed=89)=>{
  const {params,events}=pool.presets[index];
  return new Trial(pool,{initial:params,seed,events,cursor});
};
const arms=['live','twin'];
const act=(t,id)=>t.apply({id});
const sample=(x,y)=>period(x,W)+W*period(y,H);

test('The guided tape keeps a single evolving pair through each individual removal',()=>{
  const stops=walks.find(w=>w.id==='wake').items;
  const t=new Trial(pool,makeRecipe(stops[0]).trial);
  const fields=arms.map(k=>t.state[k].f);
  const original=structuredClone(t.state);
  const check=(tick)=>{
    while(t.tick<tick)t.advance();
    for(const [i,k] of arms.entries()){
      assert.equal(t.state[k].f,fields[i]);
      assert.equal(t.state[k].f.t,tick);
    }
    return t.read();
  };
  check(99);assert(t.read().field>0&&t.read().linkGap>0);
  check(100);assert.equal(t.read().left,0);assert.equal(t.read().right,0);
  check(136);assert.equal(t.read().turn,0);
  const swimmer=t.state.live.bodies[0],yaw=swimmer.yaw;
  check(172);assert.equal(t.read().pace,0);
  const {x,y,pulses}=swimmer;
  check(210);
  assert.deepEqual([swimmer.x,swimmer.y,swimmer.yaw],[x,y,yaw]);
  assert(swimmer.pulses>pulses);
  const total=t.read().total;
  check(235);assert.equal(t.read().total,total);
  check(236);
  assert.equal(t.read().total,total);
  for(const k of arms)assert.deepEqual(t.state[k].bodies,[]);
  for(const key of ['distance','focusGap','pace','turn','left','right','bodyLinks'])assert.equal(t.read()[key],null);
  assert.deepEqual(pool.rows(t.state,t.params).rows.map(r=>r[1]).filter(x=>x!=='water'),[]);
  assert.equal(t.read().bodies,0);
  check(270);
  const baseline=structuredClone(t.state);
  assert(t.read().flatGap>0);
  assert.notDeepEqual(baseline.live.f.east,original.live.f.east);
  for(let n=1;n<40;n++){
    const r=check(270+n);
    assert.equal(r.field,0);assert(r.linkGap>0);
    assert(r.linkGap+1e-13>=.9935**n*r.flatGap);
  }
  for(const k of arms) {
    const f=t.state[k].f;
    assert(f.phase.every(v=>v===f.phase[0])&&f.speed.every(v=>v===0));
    assert.notDeepEqual(f.east,baseline[k].f.east);
    assert.notDeepEqual(f.south,baseline[k].f.south);
  }
  check(310);assert.equal(t.read().peak,null);assert.equal(t.read().field,0);
  check(311);
  assert.equal(t.read().outside,0);assert(t.read().residual<2e-15);
  close(t.read().peak,.0011809483492524,1e-11);
  const taken=structuredClone(t.state.test);
  check(312);
  assert.deepEqual(t.state.live.bodies,t.state.twin.bodies);
  const fresh=t.state.live.bodies[0];
  assert.notEqual(fresh.trailX.buffer,t.state.twin.bodies[0].trailX.buffer);
  const [u,v]=feeler(fresh,-1);
  close(u,W/2+1.5);close(v,H/2+.5);
  assert.equal(t.read().distance,0);
  check(stops.at(-1).to);
  assert.deepEqual(t.state.test,taken);
  assert.equal(t.read().total,total);
  assert(t.read().distance>.001&&t.read().distance<.01);
  assert.deepEqual(makeRecipe(stops.at(-1),true).trial,t.snapshot());
});

test('Lifting never reseeds the bath. Levelling preserves every east and south edge, and only those differences matter',()=>{
  const t=new Trial(pool,{seed:47,cursor:175});
  const baths=arms.map(k=>structuredClone(t.state[k].f));
  act(t,'lift');
  for(const [i,k] of arms.entries())assert.deepEqual(t.state[k].f,baths[i]);
  act(t,'align');
  for(const [i,k] of arms.entries()){
    const f=t.state[k].f;
    for(const dir of ['east','south'])assert.deepEqual(f[dir],baths[i][dir]);
  }
  const copy=t.fork();
  act(copy,'match');
  assert.equal(copy.read().linkGap,0);assert(t.read().linkGap>0);
  for(const run of [copy,t]){
    run.seek(240);
    act(run,'probe');
    // An early attempt to send a reader cannot contaminate the first step.
    act(run,'listen');assert.equal(run.read().bodies,0);
    run.advance();
    assert.equal(run.read().outside,0);assert(run.read().residual<1e-14);
  }
  assert(t.read().peak>0);assert.equal(copy.read().peak,0);
  act(t,'align');assert.equal(t.state.test,null);assert.equal(t.read().field,0);
});

test('Read all four old bonds by direct coordinate lookup, including corners of the torus',()=>{
  const t=after(8,309);
  const {live,twin}=t.state;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const q=sample(x,y);
    const expected=[
      [sample(x,y-1),'south',sample(x,y-1)],[sample(x+1,y),'east',q],
      [sample(x,y+1),'south',q],[sample(x-1,y),'east',sample(x-1,y)]
    ];
    predictions(live.f,twin.f,q).forEach((r,i)=>{
      const [site,dir,k]=expected[i];
      assert.equal(site,r.site);
      assert.equal(r.predicted,DT*(live.f[dir][k]-twin.f[dir][k]));
    });
  }
  for(const x of [0,1,W-1])for(const y of [0,1,H-1]){
    const u=t.fork();u.apply({id:'point',view:'echo',x:(x+.5)/W,y:(y+.5)/H});
    assert.equal(u.state.test.q,sample(x,y));
    // At 39 silent ticks a quarter turn crosses the cut of the angle chart.
    assert(u.state.live.f.phase[u.state.test.q]<0);
    u.advance();
    const {test:r}=u.state;
    assert.equal(r.outside,0);
    for(const edge of r.readings){
      close(edge.actual,edge.predicted,2e-15);
      assert(Math.abs(edge.actual)<=.16);
    }
    const q=r.q;
    close(wrap(u.state.live.f.phase[q]-u.state.twin.f.phase[q]),
      -r.readings.reduce((n,e)=>n+e.predicted,0),2e-15);
  }
  assert.equal(centre(live.f),sample(32,20));
});

test('A real signal can fall below numerical resolution during a very long wait',()=>{
  // One bond at a time exercises exactly the response interpolation and live
  // clock kernel used by this instrument, including floating-point rounding.
  const t=after(8,270),a=t.state.live.f,b=t.state.twin.f;
  const q=centre(a);
  const gap=Math.abs(a.east[q]-b.east[q]);
  assert(gap>0);
  for(let n=1;n<=6000;n++){
    wave(a,0);wave(b,0);
    if([10,80,1000,6000].includes(n)){
      assert.equal(a.phase[q],b.phase[q]);
      assert(Math.abs(a.east[q]-b.east[q])+2e-13>=gap*.9935**n);
      assert(a.east.every(x=>x>=0&&x<=4));
    }
  }
  assert(Math.abs(a.east[q]-b.east[q])<1e-9);
  assert(linkDistance(a,b)<1e-8);
});

test('Erase K and cut sensing are different controls. Compare their bodies, not just the rounded distance',()=>{
  const [live,erased,blind]=[8,9,10].map(i=>after(i,658));
  assert.equal(erased.read().peak,0);assert.equal(erased.read().linkGap,0);
  assert.equal(erased.read().field,0);assert.equal(erased.read().distance,0);
  assert.equal(blind.read().peak,live.read().peak);
  assert.equal(blind.read().distance,0);
  assert.notDeepEqual(live.state.live.bodies,live.state.twin.bodies);
  for(const t of [erased,blind])assert.deepEqual(t.state.live.bodies,t.state.twin.bodies);
  for(const k of arms){
    assert.deepEqual(blind.state[k].f,live.state[k].f);
    for(const t of [erased,live,blind])assert.equal(t.state[k].bodies[0].pulses,0);
  }
  const end=structuredClone(live.state);
  const snapshot=JSON.parse(JSON.stringify(live.snapshot()));
  live.seek(150);live.seek(658);assert.deepEqual(live.state,end);
  assert.deepEqual(new Trial(pool,snapshot,{bytes:0}).state,end);
});

test('The empty starts contain no swimmer cues. Winding counts use both seams and reject half-turns',()=>{
  const noisy=after(11),flat=after(12);
  for(const t of [noisy,flat])for(const k of arms){
    assert.deepEqual(t.state[k].bodies,[]);
    const f=t.state[k].f;
    assert(f.east.every(x=>x===1)&&f.south.every(x=>x===1)&&f.speed.every(x=>x===0));
  }
  const initial=noisy.read();
  assert.equal(initial.positive,initial.negative);assert(initial.positive>0);
  noisy.seek(311);flat.seek(311);
  assert.equal(flat.read().positive+flat.read().negative,0);
  assert(flat.state.live.f.phase.every(x=>x===flat.state.live.f.phase[0]));
  assert(flat.read().links>1);assert(noisy.read().positive<initial.positive);
  assert.equal(noisy.read().positive,noisy.read().negative);assert.equal(noisy.read().ambiguous,0);
  assert.equal(noisy.read().field,0);assert.equal(noisy.read().linkGap,0);
  const f=field(2,2);
  f.phase.set([0,Math.PI/2,-Math.PI/2,-Math.PI]);
  const points=[];
  assert.deepEqual(circulation(f,(x,y,n)=>points.push([x,y,n])),{positive:2,negative:2,unresolved:0});
  assert.deepEqual(points,[[1,1,1],[2,1,-1],[1,2,-1],[2,2,1]]);
  f.phase.set([0,Math.PI,0,0]);
  assert.deepEqual(circulation(f),{positive:0,negative:0,unresolved:4});
});
