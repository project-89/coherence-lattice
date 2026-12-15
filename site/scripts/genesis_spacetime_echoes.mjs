// Explicit offline extract of public summaries. No strain recordings or
// synthetic waveforms are shipped in this file.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {limit90} from '../src/js/physics/black-holes-model.js';

export const destination=new URL('../public/data/genesis/spacetime-echoes.json',import.meta.url);
const path='foundation/experiments/lattice_physics/results/kz_pilot_2026-12-01/exp_lp032_ligo_o4a_ringdown_qnm_and_boltzmann_echoes.json';
const filters={flat:'flat_inf',cold:'boltz_g0p5',thermal:'boltz_g1p0',hot:'boltz_g2p0'};
const keys=['gwtc_o1_o3_10ev_sf','gwtc_plus_o4a_14ev','full_o1_o4_16ev'];
export function extract() {
  const bytes=readFileSync(new URL('../../'+path,import.meta.url));
  const sha256=createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha256,'ea6b6ef1049bab9abe64072dd2869c743694126d888fa4a3fb56fdc3b6320583');
  const data=JSON.parse(bytes);
  const source=data.part_b_boltzmann_echo_restack;
  const cohorts={};
  for(const key of keys) {
    const c=source.cohorts[key],arms={};
    for(const [label,id] of Object.entries(filters)){
      const trial=c['inj_'+id];
      const scan=c[id];
      const target=scan.target_windows.kerr_planck_1log;
      const curve=trial.curve.map(q=>[q.amp_horizon_ratio,q.frac_exceed_obs]);
      assert.equal(trial.reached_90cl,true);
      assert.equal(trial.obs_threshold_z,target.obs_max_z);
      assert.equal(+limit90(curve).toFixed(4),trial.upper_bound_90cl_horizon_ratio);
      assert.equal(scan.phase_flip,-1);
      assert.equal(scan.gamma_cav,.5);
      arms[label]={key:id,localP:target.p_local,limit90:trial.upper_bound_90cl_horizon_ratio,
        detectorLimit90:trial.upper_bound_90cl_det_rms_ratio,
        gamma:scan.gamma_B,trials:trial.n_trials_per_amp,curve,
        survival:scan.per_event_eta1,centroidHz:scan.per_event_f_eff_e1_hz};
    }
    cohorts[c.n_events]={key,events:c.event_names,arms};
  }
  const templates=Object.fromEntries(data.part_a_ringdown_qnm_spectroscopy.events
    .filter(q=>['GW150914','GW250114_082203','GW231123_135430'].includes(q.name))
    .map(q=>[q.name,{mass:q.mf_det,spin:q.final_spin,frequency:q.kerr_220.f_hz,tau:q.kerr_220.tau_ms}]));
  const q=source.cohorts.full_o1_o4_16ev.boltz_g1p0;
  return {credit:'Foundation EXP-LP-032 using public GWOSC H1 and L1 data',
    status:'PRELIMINARY / EXPLORATORY',foundation:'b107e4a45491b6edac783beb133bed789a19843d',source:{path,sha256},
    notes:'Part A template parameters in detector-frame solar masses, dimensionless spin, Hz and ms. Part B uses unified splice-free cohorts. Each curve pairs injected first-echo horizon amplitude with the fraction of off-source trials exceeding the observed target. Per-event arrays follow the named event order. Survival gives the norm of the first filtered template relative to the original.',
    target:'kerr_planck_1log',window:q.target_windows.kerr_planck_1log.window,
    offTarget:{delay:q.on_max_opt_dt,optimalGlobalP:q.p_global_opt,equalGlobalP:q.p_global_eq},
    templates,cohorts};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
  writeFileSync(destination,JSON.stringify(extract(),null,2)+'\n');
