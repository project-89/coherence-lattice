// Run explicitly from a checkout containing Foundation. Published JSON is a
// deterministic subset of the two archived results. Builds do not need Python,
// the GWOSC cache or the Foundation checkout.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';

export const destination = new URL('../public/data/physics/black-holes.json', import.meta.url);
const directory = 'foundation/experiments/lattice_physics/results/kz_pilot_2026-12-01/';
function source(name) {
  const path = directory + name;
  const bytes = readFileSync(new URL('../../' + path, import.meta.url));
  return {
    data: JSON.parse(bytes),
    receipt: {path, sha256: createHash('sha256').update(bytes).digest('hex')}
  };
}

export function extract() {
  const core = source('exp_lp027a_3d_horizon_core_gw_absorption.json');
  const search = source('exp_lp032_ligo_o4a_ringdown_qnm_and_boltzmann_echoes.json');
  const cohort = 'full_o1_o4_16ev';
  const stack = search.data.part_b_boltzmann_echo_restack.cohorts[cohort];
  function select(key) {
    const scan = stack['inj_' + key];
    const window = stack[key].target_windows.kerr_planck_1log;
    assert.equal(scan.reached_90cl, true);
    assert.equal(scan.obs_threshold_z, window.obs_max_z);
    return {
      key, target: scan.target, delayWindow: window.window, localP: window.p_local,
      trialsPerPoint: scan.n_trials_per_amp,
      limit90: scan.upper_bound_90cl_horizon_ratio,
      detectorRmsLimit90: scan.upper_bound_90cl_det_rms_ratio,
      curve: scan.curve.map(row => [row.amp_horizon_ratio, row.frac_exceed_obs])
    };
  }
  return {
    status: 'PRELIMINARY / EXPLORATORY',
    sources: [core.receipt, search.receipt],
    units: 'Ratios. Curve pairs give injected first-echo peak amplitude relative to merger in the horizon frame, then fraction of off-source trials exceeding the observed target statistic.',
    method: 'EXP-LP-032, Part B. Search at one specified delay. Limits interpolate the first 90% crossing of the running maximum. No echo detected at this target. The 027A simulation is a separate conditional comparison.',
    cohort, events: stack.event_names, nEvents: stack.n_events,
    coreAmplitude: core.data.summary.live_R_coh_amp,
    coreEnergyFraction: core.data.summary.live_R_coh_sq,
    comparison: stack.vs_exp_lp027a_Rcoh_0p118.R_coh_lp027a,
    flat: select('flat_inf'), thermal: select('boltz_g1p0')
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeFileSync(destination, JSON.stringify(extract(), null, 2) + '\n');
}
