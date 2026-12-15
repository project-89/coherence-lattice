// One-time extract for Genesis. Run with a Foundation checkout at the pin
// below and EXP-LP-023's public Cobaya BAO covariance file in data_cosmology.
// A second argument may supply the covariance file from a separate cache.
// The site and tests consume only the published local extract.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const pin='b107e4a45491b6edac783beb133bed789a19843d';
const base='foundation/experiments/lattice_physics/';
const receipts='results/kz_pilot_2026-12-01/';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const full=path=>new URL('../../'+base+path,import.meta.url);
const file=(path,sha256)=>{
  const bytes=readFileSync(full(path));
  assert.equal(digest(bytes),sha256);
  return {data:JSON.parse(bytes),source:{path:base+path,sha256}};
};
export const destination=new URL('../public/data/genesis/spacetime-desi.json',import.meta.url);
export function extract(covfile){
  const b=file(receipts+'exp_lp023b_desi_pantheon_sequestering_audit.json',
    '6df67ba9da977f92a90dd12bf91e4da1ab16c66ea419c8838a364c7102f75a44');
  const e=file(receipts+'exp_lp023e_5sigma_multiprobe_desy5_union3_lensing_audit.json',
    'd33be4434d871c40a852675ed50cf2d2596d364b86322e0e24b855d57aff430b');
  const data=b.data.datasets.desi_dr2_bao;
  const hashes=e.data.datasets_and_sha256_provenance.file_sha256_hashes;
  const bytes=readFileSync(covfile??full(data.file_cov));
  const covSha256=digest(bytes);
  assert.equal(covSha256,hashes.desi_dr2_bao_cov_txt??hashes['desi_dr2_bao_cov.txt']);
  const covariance=bytes.toString('utf8').trim().split(/\r?\n/).map(s=>s.trim().split(/\s+/).map(Number));
  assert.equal(covariance.length,13);
  const rows=data.values.map((value,i)=>{
    assert.equal(covariance[i].length,data.n_points);
    assert.equal(Math.sqrt(covariance[i][i]),data.errors[i]);
    return [data.redshifts[i],data.quantities[i].slice(0,2),value];
  });
  return {
    credit:data.citation,foundation:pin,status:'PRELIMINARY / EXPLORATORY',
    note:'DESI DR2 BAO means from EXP-LP-023b. The associated covariance uses the same row order including DH then DM at redshift 2.33. EXP-LP-023e pins the original input bytes.',
    sources:[b.source,e.source],inputs:[
      {path:base+data.file_mean,sha256:hashes['desi_dr2_bao_mean.txt']},
      {path:base+data.file_cov,sha256:covSha256}
    ],
    columns:['effective_redshift','distance','value_in_drag_radii'],
    rows,covariance
  };
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
  writeFileSync(destination,JSON.stringify(extract(process.argv[2]),null,2)+'\n');
