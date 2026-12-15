// Run from site/ with node scripts/extract_periodic_table.mjs [path/to/Foundation] [--check].
// Read the recorded Git blobs without changing the Foundation checkout. No experiment runs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const repo = args.find(arg => !arg.startsWith('--')) || fileURLToPath(new URL('../../foundation', import.meta.url));
const revision = '360151131d255ecb98a6bd3ebff3663c61b453ef';
const inputs = {};
function read(relative, digest) {
  const path = 'experiments/lattice_physics/' + relative;
  const bytes = execFileSync('git', ['-C', repo, 'show', revision + ':' + path], {maxBuffer: 6 * 1024 * 1024});
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, path);
  inputs[path] = digest;
  return JSON.parse(bytes);
}
const receipt = read('results/exp_lp095_results.json', 'e6fee14325a917e65cb696aebbe6a29370d41724e6c4f1e7f36acbe5095b0003');
const bundle = read('results/exp_lp095_simulator_bundle.json', '854f77ae142037a12493f882f5df01e3905538b366cab8cc268f53f5b7f327e5');
const asd = read('data/nist_asd_ie1_z1_108.json','3e1bdb167358fa275ece33f477ce122972d362603909ca0ed21fc7909512b0e6');
const { t1_controls: controls, t2_primary_periodic_table: series } = receipt.parts;
const provenance = {
  experiment: 'EXP-LP-095 R2', evidence: 'PRELIMINARY / EXPLORATORY',
  attribution: 'Michael Sharpe, Project 89 and contributors. Coherence-First Foundation, 2026. Adapted selection of recorded results. Reference data from NIST Atomic Spectra Database, Ionization Energies Form.',
  repo: 'project-89/Foundation', revision, runRevision: receipt.environment.git_commit,
  sha256: inputs, nistQuery: asd.query_url,
};
assert.equal(provenance.runRevision, bundle.provenance.git_commit);
const names = ['Meitnerium', 'Darmstadtium', 'Roentgenium', 'Copernicium', 'Nihonium', 'Flerovium', 'Moscovium', 'Livermorium', 'Tennessine', 'Oganesson'];
const elements = series.elements.map((r, index) => {
  const z = index+1;
  const independent = controls.bosonic_independent_null[index];
  const unscreened = controls.unscreened_coulomb_stiefel[index];
  const ref = asd.elements[index];
  for (const row of [r, independent, unscreened, ...(ref ? [ref] : [])]) {
    assert.equal(row.Z, z);
    assert.equal(row.symbol, r.symbol);
  }
  assert.equal(r.IE1_NIST_eV, ref?.ie_eV ?? null);
  assert.equal(r.nist_direct_experimental, ref?.is_experimental_direct ?? false);
  const name = ({13:'Aluminium', 55:'Caesium'})[z] || ref?.name || names[z-109];
  assert.ok(name);
  return {
    z, symbol:r.symbol, name,
    shared:independent.IE1_eV, unscreened:unscreened.IE1_eV,
    frozen:r.IE1_Frozen_eV, living:r.IE1_Living_R23_eV,
    nist:r.IE1_NIST_eV, kind:ref ? (ref.is_experimental_direct ? 'direct' : 'evaluated') : 'absent',
    converged:r.converged_all4, occupations:r.occ_l_Living,
    density:Boolean(bundle.showcase_trajectories[z])
  };
});
const profiles = Object.values(bundle.showcase_trajectories).map(t => {
  assert.equal(elements[t.Z-1].symbol, t.symbol);
  assert.deepEqual(t.checkpoints_Living_R23.at(-1).rho_r, t.rho_r_Living_R23);
  return {
    z:t.Z, radius:t.r_q, weight:t.w_q,
    frames:t.checkpoints_Living_R23.map(f=>({step:f.iter, radial:f.rho_r})),
  };
});
function emit(name, data) {
  const dest = new URL('../public/data/physics/' + name + '.json', import.meta.url);
  const contents = JSON.stringify(data) + '\n';
  if (args.includes('--check')) {
    if (readFileSync(dest,'utf8') !== contents) throw Error(name + ' differs from the pinned source');
  } else writeFileSync(dest, contents);
  console.log(name, Buffer.byteLength(contents), createHash('sha256').update(contents).digest('hex'));
}
emit('periodic-table-results', {
  provenance,
  units:'First ionisation energies in eV. The four angular populations sum projected electron counts over radial indices for s, p, d and f in the adaptive neutral calculation.',
  status:'Convergence flag for all applicable neutral and ion calculations in both screened arms. Missing NIST entries remain null.',
  // The preview uses the actual final neutral density for each available atom.
  // Earlier solver checkpoints and quadrature weights load only on replay.
  finalProfiles:profiles.map(p=>({z:p.z,radius:p.radius,radial:p.frames.at(-1).radial})),
  profileUnits:'Spherical radial counts in electrons per Bohr radius at each radius in Bohr radii. Neutral adaptive calculation, final checkpoint.',
  elements,
});
emit('periodic-table-density', {
  provenance,
  units:'Neutral adaptive calculations. Step counts are optimiser iterations. Radius and quadrature weights in Bohr radii. Radial density in electrons per Bohr radius. The weighted sum gives electron count.',
  profiles,
});
