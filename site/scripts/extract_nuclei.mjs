// node scripts/extract_nuclei.mjs [path/to/Foundation] [--check]
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const repo=process.argv.slice(2).find(a=>!a.startsWith('--'))||fileURLToPath(new URL('../../foundation',import.meta.url));
const revision='360151131d255ecb98a6bd3ebff3663c61b453ef';
const path='experiments/lattice_physics/results/exp_lp094_results.json';
const sha256='0852e007231fbb21952d3eda1ebf3b143eeae5a6f3a60efa095485dc7473737c';
const blob=execFileSync('git',['-C',repo,'show',revision+':'+path],{maxBuffer:4*1024*1024});
assert.equal(createHash('sha256').update(blob).digest('hex'),sha256);
const {parts,environment,summary}=JSON.parse(blob);
const binding=parts.test3_binding_audit;
const cells=[2,3,4].map(b=>{
  const run=arm=>parts.test2_platonic_emergence.fusion_summary['B'+b+'_'+arm+'_Skyrme'];
  const living=run('Living'),frozen=run('Frozen');
  assert.equal(living.L_fusion,frozen.L_fusion);
  const energies=[32,...(b===4?[40]:[])].flatMap(size=>['PBC','Dirichlet'].map(wall=>{
    const small=wall==='PBC'?binding.primary_L32_bindings:binding.dirichlet_L32_bindings;
    const r=size===40?binding.isolated_L40_B4_bindings[wall]:small['B'+b];
    assert.equal(r.B,b);
    const frozen=[r.F1,r.FB],living=[r.L1,r.LB];
    const delta=([one,whole])=>1-whole/(b*one);
    assert.ok(Math.abs(delta(frozen)-r.Delta_F)<1e-12&&Math.abs(delta(living)-r.Delta_L)<1e-12);
    return {size,wall,frozen,living};
  }));
  return {b,shapeGrid:living.L_fusion,
    shape:{living:[living.primary_success,living.primary_total],frozen:[frozen.primary_success,frozen.primary_total]},
    energies, angular:parts.part0_selftests.rational_map_angular_fixtures['R'+b]};
});
const content=JSON.stringify({
  provenance:{experiment:'EXP-LP-094',evidence:'PRELIMINARY / EXPLORATORY',
    attribution:'Michael Sharpe, Project 89 and contributors. Coherence-First Foundation, 2026. Selected reference moments, fusion counts and model energies.',
    repo:'project-89/Foundation',revision,path,sha256,runRevision:environment.git_head,script:summary.script_relpath,scriptSha256:summary.script_sha256},
  units:'Shape pairs are primary successes and total trials. Energy pairs are the single and composite energies in model units. Size gives sites per edge.',cells
},null,2)+'\n';
const file=new URL('../public/data/physics/nuclei-results.json',import.meta.url);
if (process.argv.includes('--check')) assert.equal(readFileSync(file,'utf8'),content);
else writeFileSync(file,content);
console.log('EXP-LP-094',content.length,'bytes',createHash('sha256').update(content).digest('hex'));
