import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ready} from '../src/js/genesis/atlas.js';
import {Trial,defaults} from '../src/js/genesis/engine.js';
import {comparison} from '../src/js/genesis/pairs.js';
import {advance,compassModel,start} from '../src/js/genesis/compass/motion.js';
import {DELTA,planeSolver,tolerance} from '../src/js/genesis/compass/plane.js';
import {advance as exactStep,launch} from '../src/js/genesis/molecule/motion.js';

const json=name=>JSON.parse(readFileSync('public/data/genesis/'+name+'.json','utf8'));
const ins=await ready('compass');
const model=compassModel(json('molecule'));
const seam={...defaults(ins),impact:.988};
const trial=(initial={},cursor=430)=>new Trial(ins,{initial:{impact:.988,...initial},cursor},{bytes:0});
const close=(x,y,tol)=>assert.ok(Math.abs(x-y)<=tol,x+' differs from '+y+' by more than '+tol);
const max=(x,y)=>Math.max(...x.map((v,i)=>Math.abs(v-y[i])));

test('An excited ray is stationary and has a zero residual but fails the full-space check',()=>{
  const solve=planeSolver(3);
  const data={G:[1,0,0,0,1,0,0,0,1],H:[-2,0,0,0,-1,0,0,0,0],dH:[[1,0,0,0,1,0,0,0,0]],dG:[Array(9).fill(0)]};
  const held=solve(data,[0,1,0],1,seam);
  assert.equal(held.defect,0);
  assert.equal(held.steps,0);
  assert.equal(held.reason,'gap');
  const good=solve(data,[1,0,0],1,seam);
  assert.equal(good.defect,0);
  assert.equal(good.steps,0);
  assert.equal(good.reason,null);
  // A missing third direction can fool every turn within the initial plane.
  data.H[8]=-2.5;
  const hidden=solve(data,[1,1,0],1,seam);
  assert.ok(hidden.defect<1e-7);
  assert.equal(hidden.reason,'gap');
  data.H[8]=-2+.9*DELTA;
  assert.equal(solve(data,[1,0,0],1,seam).reason,'gap');
  data.H[8]=-2+1.1*DELTA;
  assert.equal(solve(data,[1,0,0],1,seam).reason,null);
});

test('Each accepted bound encloses the independently diagonalized force across the archived geometries',()=>{
  const ref=json('molecule-checks');
  let good=0,ties=0;
  for(const row of ref.rows){
    const got=model.solveAt(row.x,{...seam,budget:256},null);
    const exact=model.solve(row.x);
    if(exact.gap<DELTA){
      assert.ok(got.orbit.reason);ties++;
    }
    if(got.orbit.reason)continue;
    const {f,orbit:o}=got;
    close(Math.hypot(...o.y),1,2e-14);
    close(f.count,3,5e-13);
    assert.ok(max(f.force,exact.force)<=o.bound+1e-11);
    assert.ok(Math.abs(f.energy-exact.energy)<=o.energy+1e-11);
    assert.ok(o.bound<=tolerance[seam.grade]&&o.energy<=tolerance[seam.grade]);
    const reversed=model.solveAt(row.x,seam,{k:o.k,c:o.c.map(v=>-v)});
    close(max(f.force,reversed.f.force),0,2e-12);
    close(max(f.P,reversed.f.P),0,2e-12);
    good++;
  }
  assert.ok(good>=20,good+' accepted');
  assert.ok(ties>0);
});

test('No reference force can enter the compass and the reported force drives both halves of a step',()=>{
  const blind={...model,solve:()=>assert.fail('Reference used by the trial')};
  const p={...seam,audit:false},s=start(blind,p);
  let deviation=0;
  const dt=.03;
  do{
    const x=s.x.slice(),v=s.v.slice(),initial=s.f.force;
    advance(blind,s,p,dt);
    for(let i=0;i<6;i++){
      const half=.5*dt*model.acceleration/s.mass[i>>1];
      close(x[i]+dt*(v[i]+half*initial[i]),s.x[i],3e-14);
      close(v[i]+half*(initial[i]+s.f.force[i]),s.v[i],3e-14);
    }
    deviation=Math.max(deviation,max(model.solve(s.x).force,s.f.force));
  }while(!s.exit);
  assert.ok(deviation>1e-10&&deviation<1e-5);
  const audited=trial();
  for(const key of ['x','v','f','orbit','work','exit','partner','angle','steps'])
    assert.deepEqual(s[key],audited.state[key],key);
  assert.equal(s.partner,2);
  const off=trial({audit:false},15).read();
  for(const key of ['error','peakError','misses','violations'])assert.equal(off[key],null);
});

test('Force release changes the detected pair on the selected example at both time steps',()=>{
  const pair=comparison(ins,89,430);
  assert.equal(pair.reference.initial.impact,.988);
  for(const fine of [false,true]){
    const checked=trial({...pair.reference.initial,fine});
    const cheap=trial({...pair.trial.initial,fine});
    const a=checked.read(),b=cheap.read();
    for(const t of [checked,cheap]){
      const result=t.read();
      assert.equal(result.violations,0);
      assert.ok(result.peakEnergy<=1e-5);
      assert.equal(result.checks,t.state.steps+1);
      assert.equal(result.held,0);
      assert.equal(result.gapCheck,1);
      assert.ok(t.state.angularDrift<1e-12);
    }
    assert.equal(checked.state.partner,2);
    assert.equal(cheap.state.partner,0);
    assert.equal(a.misses,0);
    assert.ok(a.peakBound<=1e-5&&a.peakError<5e-9);
    assert.ok(b.misses>1000&&b.peakError>3e-4&&b.work<a.work);
    assert.ok(b.drift>a.drift*40);
  }
  for(const impact of [.8,1])for(const rule of ['energy','both'])
    assert.equal(trial({impact,rule}).read().exchange,impact===1?0:1);
});

test('Continuation and adaptation are separate controls. A capped solve withholds the next kick.',()=>{
  const live=trial(),fresh=trial({cold:true}),frozen=trial({frozen:true});
  assert.ok(live.state.orbit.k>2);
  assert.equal(frozen.state.orbit.k,1.25);
  assert.ok(fresh.read().work>live.read().work);
  assert.ok(frozen.read().work<live.read().work);
  for(const t of [fresh,frozen])assert.equal(t.state.partner,live.state.partner);
  const p={...seam,budget:24};
  const stopped=start(model,p);
  let last;
  do{
    last={x:stopped.x.slice(),v:stopped.v.slice(),t:stopped.time};
    advance(model,stopped,p,.03);
  }while(!stopped.exit);
  assert.equal(stopped.exit,'budget');
  assert.equal(stopped.refused.steps,p.budget);
  assert.ok(stopped.time>0&&stopped.time<stopped.tried.time);
  assert.deepEqual(last,{x:stopped.x,v:stopped.v,t:stopped.time});
  assert.equal(stopped.partner,null);
  assert.equal(trial({budget:1},0).read().checks,0);
});

test('Coordinates, force chart samples, one-time resets and cloud probes replay exactly',()=>{
  const t=trial({},120);
  for(let j=0;j<9;j++){
    t.apply({id:'point',view:'lantern',x:(j+.5)/9,y:.5});
    assert.equal(t.read().choice,j+1);
    close(t.read().weight,t.state.orbit.y[j]**2,1e-15);
  }
  t.apply({id:'point',view:'audit',x:.05,y:.5});
  close(t.read().sampled,3.6,1e-12);
  t.apply({id:'point',view:'flight',x:.5,y:.5});
  assert.ok(t.read().density>0);
  t.apply({id:'forget'});
  t.advance();t.advance();
  assert.equal(t.read().erased,1);
  const fresh=new Trial(ins,JSON.parse(JSON.stringify(t.snapshot())));
  assert.deepEqual(t.state,fresh.state);
  assert.deepEqual(Object.keys(t.read()).sort(),Object.keys(ins.metrics).sort());
  const {columns,rows}=ins.rows(t.state);
  for(const row of rows)assert.equal(row.length,columns.length);
});

test('A C99 and NumPy trajectory supplies a separate reference at the chosen offset',()=>{
  const ref=json('compass-reference');
  assert.equal(ref.launch.impact,.988);
  assert.deepEqual(ref.shots.map(x=>x.dt_fs),[.03,.015]);
  for(const row of ref.shots){
    const p={...seam,...ref.launch,fine:row.dt_fs===.015};
    const direct=launch(model,{...p,response:12});
    const live=start(model,p);
    for(const sample of row.samples){
      while(direct.steps<sample.k&&!direct.exit)exactStep(model,direct,{...p,response:12},row.dt_fs);
      while(live.steps<sample.k&&!live.exit)advance(model,live,p,row.dt_fs);
      assert.equal(direct.steps,sample.k);
      assert.equal(live.steps,sample.k);
      assert.ok(max(direct.x,sample.x)<2e-8);
      assert.ok(max(live.x,sample.x)<1.5e-5);
    }
    for(const s of [direct,live]){
      assert.equal(s.partner,2);
      assert.equal(s.steps,row.steps);
      assert.equal(row.pair,'BC');
      close(s.angle,row.angle,.0002);
    }
  }
});
