// Extract just the three experiments used to investigate the scale handoff.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const revision='8991bf39354599224e3a1d93f606bccffdbddafa';
const sha=data=>createHash('sha256').update(data).digest('hex');
const source=file=>execFileSync('git',['-C',process.env.FOUNDATION_RESEARCH||'../foundation','show',revision+':'+file],{maxBuffer:8e6});
const path='experiments/lattice_physics/results/exp_lp092_results.json';
const driver='experiments/lattice_physics/exp_lp092_adaptive_meta_oscillator_scaling_fidelity.py';
const bytes=source(path);
assert.equal(sha(bytes),'1b192b153f28b3f154da4ddccf4b4fa5225c54bdc5af1f67b6d23856919e0536');
const data=JSON.parse(bytes);
const d=data.parts.testD_overlap_handoff;
const clumps=d.D1b_empirical_3d_rigid_clumps;
for(const row of clumps) {
  const mean=k=>row.per_seed.reduce((n,e)=>n+e[k],0)/row.per_seed.length;
  const test=(k,field)=>assert.ok(Math.abs(mean(k)-row[field])<1e-12);
  test('k_err_pure_pert_rms','K_rms_pure_pert_recovery');
  test('k_err_F_pert_rms','K_rms_frozen_after_0p40_pert');
  test('rms_L_kir_evolving_Kint','rotor_rms_live_kirchhoff_evolving_Kint');
  test('rms_F_kir','rotor_rms_frozen_kirchhoff');
}
const output={
  schema:'genesis.scale/1',revision,path,sha256:sha(bytes),driver,driver_sha256:sha(source(driver)),
  module_sha256:data.environment.lean_mod92_sha256,
  attribution:'Foundation · EXP-LP-092 · Project 89 and contributors. Extract of part D.',
  scope:d.D1_scope_note,
  basin:d.D1a_lean_mod92_1d_basin_shadowing,clumps,waves:d.D2_smooth_wave_kirchhoff
};
const text=JSON.stringify(output,null,2)+'\n';
writeFileSync('public/data/genesis/scale.json',text);
writeFileSync('public/data/genesis/scale.json.sha256',sha(text)+'  scale.json\n');
console.log(sha(text),output.basin.length,clumps.length,output.waves.length);
