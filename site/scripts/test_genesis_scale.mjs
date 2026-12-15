import test from 'node:test';
import assert from 'node:assert/strict';
import {Trial} from '../src/js/genesis/engine.js';
import {ready} from '../src/js/genesis/atlas.js';
import {comparison} from '../src/js/genesis/pairs.js';
import {scaleData} from '../src/js/genesis/scale/recovery.js';
const near=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`);

test('A refined family and all its links continue to represent the fine lattice',async()=>{
  const i=await ready('fibres');
  const {reference,trial}=comparison(i,89);
  const fine=new Trial(i,reference),blind=new Trial(i,trial);
  for(const n of [0,23,24,25,48,72]){
    const a=fine.seek(n).read(),b=blind.seek(n).read();
    assert.equal(a.active,n<24?8:13);
    assert.equal(b.active,8);
    assert.ok(a.phase<2e-13&&a.link<2e-13);
    if(n>=24){
      assert.equal(a.members,1);
      assert.ok(b.phase>.04&&b.missed===1);
    }
  }
  fine.apply({id:'point',x:.7,y:.2,view:'tree'});
  fine.seek(97);
  near(fine.read().phase,0);
  near(fine.read().link,0);
});

test('A blind mean fails on a hidden seam. The guarded read preserves every tested decision',async()=>{
  const i=await ready('handoff'),{reference,trial}=comparison(i,89);
  assert.equal(new Trial(i,trial).read().errors,3);
  assert.equal(new Trial(i,reference).read().errors,0);
  for(const regime of ['rough','patch','edge','smooth'])for(const block of ['2','4','8','16']){
    const t=new Trial(i,{initial:{regime,block}});
    for(const cursor of [0,1,7,14]){
      t.seek(cursor);
      if(cursor===7)t.apply({id:'stir'});
      const r=t.read();
      assert.equal(r.violations,0);
      assert.equal(r.errors,0);
      near(r.residual,0);
      near(r.energy,0,1e-11);
      assert.ok(r.maxError<=t.params.tolerance+1e-12);
    }
  }
});
test('Module 92 scalar replay follows the complete 6000-step grid in both groups',async()=>{
  const i=await ready('healing');
  assert.equal(scaleData.basin.length,8);
  for(const source of scaleData.basin){
    const drive=source.delta_mode==='oscillatory'?'oscillate':'constant';
    const s=new Trial(i,{initial:{drive,group:source.group,r:String(source.r)},cursor:i.end});
    const v=s.read();
    assert.equal(v.step,6000);
    near(v.gap,source.final_abs_err);
    near(v.rate,source.mu_lo_exact);
    near(v.ceiling,source.final_lean_ceiling);
    near(v.excess,source.max_step_excess_over_lean_ceiling);
    assert.equal(v.inside,1);
    assert.ok(v.excess<0&&v.margin>0);
  }
  const t=new Trial(i,{cursor:60});
  t.apply({id:'disturb'});
  near(t.read().gap,t.read().ceiling);
  const over=new Trial(i,{initial:i.presets[1].params,cursor:i.end});
  assert.equal(over.read().ceiling,null);
  assert.ok(over.read().margin<0);
});
test('Measured recovery only compares a seeded coupling error with its frozen counterpart',async()=>{
  await ready('healing');
  const gains=[];
  let counterexample=false;
  for(const row of scaleData.clumps){
    const mean=k=>row.per_seed.reduce((sum,x)=>sum+x[k],0)/row.per_seed.length;
    const adaptive=mean('k_err_pure_pert_rms'),fixed=mean('k_err_F_pert_rms');
    near(adaptive,row.K_rms_pure_pert_recovery);
    near(fixed,row.K_rms_frozen_after_0p40_pert);
    gains.push(fixed/adaptive);
    if(mean('rms_F_kir')<mean('rms_L_kir_evolving_Kint'))counterexample=true;
  }
  assert.equal(Math.min(...gains).toFixed(3),'5.551');
  assert.equal(Math.max(...gains).toFixed(3),'9.028');
  assert.ok(counterexample);
});
