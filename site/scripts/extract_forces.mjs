// Archived two-loop running up to the separately optimised endpoints. Keep
// threshold samples (some adjacent energies coincide) and the native grids.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export const destination=new URL('../public/data/physics/forces.json',import.meta.url);
export function extract() {
  const path='foundation/experiments/lattice_physics/results/exp_lp084_results.json';
  const bytes=readFileSync(new URL('../../'+path,import.meta.url));
  const auditPath='foundation/papers/07d_living_coupling_5d_hmc_anisotropy_unification/supplemental_audit_07d.json';
  const auditBytes=readFileSync(new URL('../../'+auditPath,import.meta.url));
  const alt=JSON.parse(auditBytes).part_d_consistent_rge_and_showdown.S3b_alt_QU;
  const spectra=JSON.parse(bytes).part1_active_two_stage_spectra;
  function select(key) {
    const s=spectra[key];
    return {key,spread:s.spread_abs,trace:s.traj_mu_GeV.map((energy,i)=>[energy,...s.traj_inv_alpha[i]])};
  }
  return {
    status:'PRELIMINARY / EXPLORATORY',
    method:'EXP-LP-084 Part 1. Rows are [energy in GeV, inverse coupling 1 (GUT-normalised hypercharge), inverse coupling 2 (weak), inverse coupling 3 (strong)]. The end of each calculation is chosen to minimise max minus min for its own spectrum.',
    sources:[{path,sha256:createHash('sha256').update(bytes).digest('hex')},
      {path:auditPath,sha256:createHash('sha256').update(auditBytes).digest('hex')}],
    alternative:{key:'S3b_alt_QU',spread:alt.spread_abs,endpoint:[alt.mu_U_GeV,...alt.inv_alpha_top]},
    standard:select('S1_PureSM_NeutralSp4'), extended:select('S3b_TopPartner13TeV_WarpedAdS5')
  };
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) writeFileSync(destination,JSON.stringify(extract())+'\n');
