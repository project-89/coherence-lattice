// Build with the pinned Foundation receipts available locally. Only numerical
// summaries enter this replay. No interpolated geometries or fitted profiles.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

export const destination=new URL('../public/data/genesis/spacetime-cdt.json',import.meta.url);
const reference=JSON.parse(readFileSync(new URL('../public/data/physics/spacetime.json',import.meta.url)));
function read({path,sha256}) {
  const bytes=readFileSync(new URL('../../'+path,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256);
  return JSON.parse(bytes);
}
function arm(r) {
  const t=r.traj;
  assert.equal(r.hit_clamp,false);
  assert.equal(r.tail_v3_mean.length,40);
  assert.equal(t.epoch.length,85);
  const epochs=t.epoch.map((e,i)=>{
    assert.equal(e,i);
    assert.ok(Math.abs(t.kappa0[i]-(4*t.K_SL[i]-t.K_TL[i]))<1e-12);
    assert.ok(Math.abs(t.delta[i]-(t.K_TL[i]-t.K_SL[i])/2)<1e-12);
    return [t.K_SL[i],t.K_TL[i],t.R2_cos3_roll[i],t.O_max_over_N4[i],t.N4[i]];
  });
  return {law:r.law,score:r.R2_cos3_final,vertex:r.O_max_over_N4_final,ratio:r.N32_over_N41_final,
    phase:r.final_phase,volume:r.tail_v3_mean,epochs};
}
export function extract() {
  const [a,b]=reference.sources.map(read);
  const runs=reference.runs.map(({start,rep,score,fixedScore})=>{
    const match=r=>r.start_id===start&&r.rep===rep;
    const first=a.part1_living_flow.runs.filter(match);
    const live=arm(first.find(r=>r.law==='L_Align_57'));
    const frozen=arm(first.find(r=>r.law==='Quenched'));
    const fixed=b.partA_quenched_attractor_2990_0515.runs.find(match);
    assert.equal(live.score,score);
    assert.equal(fixed.R2_cos3,fixedScore);
    return {start,rep,live,frozen,control:{score:fixed.R2_cos3,phase:fixed.phase,
      vertex:fixed.O_max_over_N4,ratio:fixed.N32_over_N41}};
  });
  return {credit:'Foundation EXP-LP-077 Part 1 and Paper 07B supplementary controls Part A',
    status:'PRELIMINARY / EXPLORATORY',foundation:'b107e4a45491b6edac783beb133bed789a19843d',
    sources:reference.sources,controlParameters:reference.fixed,
    notes:'Arms matched by start and replica label only. Live uses L_Align_57. Frozen holds the initial spatial and temporal couplings. Control uses the separate fixed parameter pair. Volume gives the 40 aligned mean slice counts over epochs 56 through 84. Score gives late cosine-cubed R squared. Vertex and ratio give late mean maximum vertex order over N4 and N32 over N41.',
    epochColumns:['K_SL','K_TL','R2_cos3_roll','O_max_over_N4','N4'],runs};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
  writeFileSync(destination,JSON.stringify(extract())+'\n');
