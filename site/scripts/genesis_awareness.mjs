// No individual clinical records or unspent cohorts. Read aggregate public
// results and boolean outcomes of synthetic simulations only.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const repo=process.env.CONSCIOUSNESS_REPO||'../geometry-of-consciousness';
const revision='2bd1c7da7a4ada4a4de0e72a5289216a41d9df34';
const sha=data=>createHash('sha256').update(data).digest('hex');
const sources=[];
function source(file,digest) {
  const bytes=execFileSync('git',['-C',repo,'show',revision+':'+file]);
  assert.equal(digest,sha(bytes));
  sources.push({file,sha256:digest});
  return JSON.parse(bytes);
}
// The archived portal edition adds a caveat field to the raw NHD-REM summary so
// the downloaded JSON cannot be read as a formal F3 firing. The upstream blob
// hash is verified first, then the deterministic caveat transform is applied.
const NHD_SOURCE_SHA256='95d98d8e5a0fb5b12a1eee75c08cb639388f195122367f4725277bde0b151f98';
const NHD_ARCHIVE_SHA256='f6e53a584d411dcac6fe041ff94fe12c373b4634486d62b91e0f2bae723b1929';
const NHD_ARCHIVE_CAVEAT={
  added:'2026-12-26',
  status:'F3-passive-static is NOT formally fired; historical outcome string superseded',
  body:"The historical outcome string below ('F3-PASSIVE-STATIC FIRED') is superseded by the v4.5 audit ruling (CLAIM_LEDGER_v4.md B-08; edition notice). The only clean ruling is the ANPHY-Sleep v0.5 curvature rescission (B-06: 93-100% reproduced by matched-covariance Gaussian / linear M6). NHD-REM reused cached discovery data with no separate preregistration, a single-seed toy power arm, and no established 12-subject brain power. Passive static-shape operationalization remains unresolved pending an instrument-valid preregistered independent test; preserved blind cohorts remain locked.",
  upstream_source_sha256:NHD_SOURCE_SHA256
};
function withArchiveCaveat(raw) {
  const text=raw.toString('utf8');
  assert.ok(text.startsWith('{\n  "experiment":'),'Unexpected NHD-REM summary layout');
  const block='  "archive_caveat": '+JSON.stringify(NHD_ARCHIVE_CAVEAT,null,2).split('\n').join('\n  ')+',\n';
  return Buffer.from(text.replace('{\n  "experiment":','{\n'+block+'  "experiment":'));
}
const passiveFile='experiments/2026-12-nhd-rem/results/nhd_rem_summary.json';
const passiveRaw=execFileSync('git',['-C',repo,'show',revision+':'+passiveFile]);
assert.equal(sha(passiveRaw),NHD_SOURCE_SHA256);
const passiveBytes=withArchiveCaveat(passiveRaw);
assert.equal(sha(passiveBytes),NHD_ARCHIVE_SHA256);
sources.push({file:passiveFile,sha256:NHD_ARCHIVE_SHA256,upstream_source_sha256:NHD_SOURCE_SHA256,archive_caveat:true});
const passive=JSON.parse(passiveBytes.toString('utf8'));
const runs=source('experiments/2026-12-protocols-v09-calibration/results/v09_oos_calibration_v2_summary.json','d1f2df6f967585df47e694000953961b4f599875fe06e15da90c545b414568c5');
const human=Object.entries(passive.brain_arm_anphy_clean8).map(([name,v])=>({
  name, wake:v.raw_w_mean, rem:v.raw_r_mean,deep:v.raw_n3_mean,raw:v.raw_wn_diff,
  wakeOnly:v.wake_only_O2,survives:v.full_O3_survivor,
  controls:Object.values(v.null_decomp).map(z=>({wakeGap:z.diff_wn_mean,remGap:z.diff_rn_mean,
    pWake:z.p_wn,pRem:z.p_rn,sidedness:z.rem_sidedness}))
}));
assert.deepEqual(human.filter(x=>x.survives).map(x=>x.name),passive.full_survivors);
assert.deepEqual(human.filter(x=>x.wakeOnly).map(x=>x.name),passive.wake_only_survivors);
const bit=(b,n)=>{assert.equal(typeof b,'boolean');return Number(b)<<n;};
const synthetic=runs.regimes.map(v=>{
  const mask=v.per_seed.map(s=>{
    const code=bit(s.L_poised,0)|bit(s.late_C_pass,1)|bit(s.S_pass,2)|bit(s.F_pass,3)|bit(s.I_pass,4);
    assert.equal(s.full4_pass,(code&15)===15);
    assert.equal(s.all5_pass,code===31);
    return code;
  });
  assert.deepEqual(v.per_seed.map(s=>s.seed),runs.seeds);
  return {model:v.label,positive:v.expected_full4,mask};
});
const raw=runs.aggregate_confusion.standalone_and_conjunction;
for(const [k,condition] of Object.entries({L:1,late_C:2,S:4,F:8,core3:7,full4:15,all5:31})){
  for(const group of [true,false]){
    const n=synthetic.filter(v=>v.positive===group).flatMap(v=>v.mask).filter(m=>(m&condition)===condition).length;
    assert.equal(n,group?raw[k].pos_hits:raw[k].decoy_fp);
  }
}
const out={
  attribution:'Geometry of Consciousness, Michael Sharpe / Project 89 and contributors, 2026. CC BY 4.0. Aggregate selection and bit packing for Genesis.',
  revision,sources,scope:'Historical NHD-REM discovery aggregates (with an added archive caveat: F3-passive-static is not formally fired) and synthetic v0.9 calibration. No clinical significance or inference of experience.',
  bits:['L','late_C','S','F','I_path'],seeds:runs.seeds,human,synthetic
};
const txt=JSON.stringify(out,null,2)+'\n';
writeFileSync('public/data/genesis/awareness.json',txt);
writeFileSync('public/data/genesis/awareness.json.sha256',sha(txt)+'  awareness.json\n');
console.log(sha(txt),human.length,synthetic.length);
