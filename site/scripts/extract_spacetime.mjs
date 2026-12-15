// Exact Part 1 parameters at each recorded epoch, plus reported late-time
// shape scores from 07B's separate matched control. The control has no trace.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

function load(path) {
  const bytes=readFileSync(new URL('../../'+path,import.meta.url));
  return {receipt:{path,sha256:createHash('sha256').update(bytes).digest('hex')},data:JSON.parse(bytes)};
}
export const destination=new URL('../public/data/physics/spacetime.json',import.meta.url);
export function extract() {
  const primary=load('foundation/experiments/lattice_physics/results/exp_lp077_results.json');
  const control=load('foundation/papers/07b_living_4d_simplicial_gravity/supplemental_controls_07b.json');
  const {runs,starts}=primary.data.part1_living_flow;
  const matched=control.data.partA_quenched_attractor_2990_0515.runs;
  return {
    status:'PRELIMINARY / EXPLORATORY',
    method:'EXP-LP-077 Part 1, L_Align_57. Each point is [kappa0, delta] for one epoch. Scores are final R² for a cosine-cubed volume profile. Matched controls at fixed parameters come from 07B supplemental Part A, matched by start and replica label only.',
    sources:[primary.receipt,control.receipt], starts,
    fixed:[2.990,.515],
    runs:runs.filter(r=>r.law==='L_Align_57').map(r=>{
      const baseline=matched.find(s=>s.start_id===r.start_id && s.rep===r.rep);
      return {start:r.start_id,rep:r.rep, score:r.R2_cos3_final, fixedScore:baseline.R2_cos3,
        trace:r.traj.epoch.map(i=>[r.traj.kappa0[i],r.traj.delta[i]])};
    })
  };
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) writeFileSync(destination,JSON.stringify(extract())+'\n');
