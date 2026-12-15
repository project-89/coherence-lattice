import test from 'node:test';
import assert from 'node:assert/strict';
import {readData} from '../src/js/genesis/matter/physics.js';
import {electronicSolver} from '../src/js/genesis/molecule/electronic.js';
import {END,PREP,DT,INNER,landscape,evaluate,turn,limits} from '../src/js/genesis/bond/clock.js';
import {orbitalModel} from '../src/js/genesis/bond/orbitals.js';
import {ready} from '../src/js/genesis/atlas.js';
import {Trial} from '../src/js/genesis/engine.js';

const inputs=await readData('genesis/molecule');
const at=orbitalModel(inputs.terms);
const ins=await ready('bond-clock');
const launch=(initial={},cursor=END,events=[])=>new Trial(ins,{initial,cursor,events},{bytes:0});
const near=(a,b,limit)=>assert.ok(Math.abs(a-b)<=limit,a+' vs '+b+' at '+limit);
const force=electronicSolver(inputs.terms,2);
const full=r=>force([-r/2,0,r/2,0]).force[2];

test('The phase pieces match a signed exponential and enclose the used force',()=>{
  let cases=0;
  for(const r of [.68,1,1.4,2.3,3,4,7,9]){
    const o=landscape(at(r));
    near(o.F,full(r),5e-14);
    const goal=Math.atan2(o.y,o.x);
    for(let d=-179;d<=179;d++){
      const a=goal+d*Math.PI/180;
      const w=evaluate(o,Math.cos(a),Math.sin(a));
      near(w.energy,o.m+o.a*w.u+o.b*w.v,5e-15);
      near(w.fidelity,Math.cos((a-goal)/2)**2,1e-15);
      assert.ok(w.difference<=w.bound+5e-15);
      if(w.safeSign)assert.equal(Math.sign(w.force),Math.sign(o.F));
      for(const k of [.05,1.2,2.17,3]){
        const z=goal+2*Math.atan(Math.tan((a-goal)/2)*Math.exp(-k*INNER));
        const next=turn(o,w,k);
        near(next.u,Math.cos(z),2e-15);
        near(next.v,Math.sin(z),2e-15);
        if(d)assert.ok(next.error<w.error);
        cases++;
      }
    }
  }
  assert.equal(cases,11488);
});

test('One hand supplies the trajectory. The separate analytic reference agrees with full four-state forces',()=>{
  for(const isotope of ['H','D']){
    const sch=launch({isotope},0);
    const accel=inputs.acceleration*2/inputs.masses[isotope];
    let r=3,v=0,F=full(r);
    for(let i=0;i<PREP;i++){
      sch.advance();
      assert.equal(sch.read().time,0);
    }
    for(let i=PREP;i<END;i++){
      v+=F*accel*DT/2;r+=v*DT;F=full(r);v+=F*accel*DT/2;
      const prev=sch.read(),last=sch.state.steps;
      sch.advance();
      const live=sch.read();
      assert.equal(sch.state.steps,last+1);
      if(last)near(live.distance,prev.distance+DT*prev.velocity+DT*DT/2*accel*prev.force,1e-14);
      near(live.reference,r,1e-11);
      assert.ok(live.bound<=limits.medium);
      assert.ok(live.error<=live.bound+1e-15);
    }
    assert.ok(sch.read().separation>1e-6);
  }
  const analytic=launch({rule:'exact'}).read();
  assert.equal(analytic.work,0);
  assert.equal(analytic.separation,0);
});

test('The energy-only control can miss a force even at half the nuclear step',()=>{
  for(const fine of [false,true]){
    const checked=launch({fine}).read(),early=launch({fine,rule:'energy'}).read();
    for(const r of [checked,early]){
      assert.equal(r.checks,1+(END-PREP)*(fine?2:1));
      assert.ok(r.maxEnergy<=limits.medium);
      near(r.time,19.2,1e-12);
    }
    assert.equal(checked.misses,0);
    assert.equal(checked.outside,0);
    assert.ok(early.misses>=early.checks-1);
    assert.equal(early.wrong,1);
    assert.ok(early.work<checked.work);
    assert.ok(early.separation>.08&&checked.separation<.0005);
  }
  const strict=launch({grade:'tight'}).read();
  assert.equal(strict.misses,0);
  assert.ok(strict.separation<5e-7);
});

test('A stronger fixed gain can beat the living link on number of corrections',()=>{
  const fast=launch({gain:2.2,frozen:true}).read();
  const adaptive=launch().read(),held=launch({frozen:true}).read();
  assert.equal(fast.stiffness,2.2);
  assert.equal(held.stiffness,1.25);
  assert.ok(adaptive.stiffness>2&&adaptive.stiffness<2.2);
  assert.ok(fast.work<adaptive.work&&adaptive.work<held.work);
  assert.ok([fast,adaptive,held].every(r=>!r.misses));
});

test('The cloud can match exactly while the force and energy change',()=>{
  const left=launch({angle:55},0),right=left.fork();
  right.apply({id:'mirror'});
  assert.equal(left.read().midpoint,right.read().midpoint);
  assert.ok(Math.abs(left.read().energy-right.read().energy)>.25);
  assert.ok(Math.abs(left.read().force-right.read().force)>.02);
  right.apply({id:'point',view:'dial',x:1,y:.5});
  near(right.read().midpoint,0,1e-30);
  right.apply({id:'point',view:'dial',x:.5,y:.5});
  assert.ok(right.read().midpoint>.01);
});

test('A blocked update cannot commit half a kick, an unexplained spin crossing or an antipodal launch',()=>{
  const starved=launch({budget:4},END);
  assert.equal(starved.state.stop,'budget');
  assert.equal(starved.read().distance,3);
  assert.equal(starved.read().time,0);
  assert.equal(starved.read().velocity,0);
  const apart=launch({kick:.75});
  assert.equal(apart.state.stop,'sector');
  assert.ok(apart.read().gap>1e-7&&apart.read().distance<10);
  const stuck=launch({opposite:true},1);
  assert.equal(stuck.state.stop,'antipode');
  assert.equal(stuck.read().time,0);
  stuck.apply({id:'nudge'});
  stuck.seek(END);
  assert.equal(stuck.read().rejected,0);
  const recipe=JSON.parse(JSON.stringify(stuck.snapshot()));
  assert.deepEqual(new Trial(ins,recipe).read(),stuck.read());
});

test('A pulse sets the initial angle only. Export, replay and a return from the future preserve it',()=>{
  const pulse={family:'pulse',profile:Array(32).fill(.125),order:1};
  const t=new Trial(ins,{carry:pulse});
  near(t.read().angle,22.5,1e-12);
  t.seek(157);t.apply({id:'mirror'});t.seek(300);
  const record=t.read();
  assert.deepEqual(t.seek(0).seek(300).read(),record);
  assert.deepEqual(new Trial(ins,JSON.parse(JSON.stringify(t.snapshot()))).read(),record);
});
