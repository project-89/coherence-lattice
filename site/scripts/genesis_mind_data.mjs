// Regenerate with the five source repositories present. Read Git objects by
// revision, independent of worktree contents. Store counts, never trial rows.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {Readable} from 'node:stream';
import {createGunzip} from 'node:zlib';

const provenance={};
function pinned(key,repo,rev,file,sha256) {
  const buf=execFileSync('git',['show',rev+':'+file],{
    cwd:new URL('../../'+repo+'/',import.meta.url),maxBuffer:32*1024*1024
  });
  assert.equal(hash(buf),sha256,file);
  provenance[key]={repo,rev,file,sha256};
  return file.endsWith('.gz') ? buf : JSON.parse(buf);
}
function hash(data){return createHash('sha256').update(data).digest('hex');}

const core='aa1e6c9ffe469645c1b99bc2c5fccf555c99aa0b';
const result=pinned('D8','coherence-core',core,'reflection/d8/fresh/result.json',
  '09073e93823245912accd4e5c98eeeff3e167d7843168b6a7c115efa5f1bc7ea');
const raw=pinned('D8Worlds','coherence-core',core,'reflection/d8/fresh/worlds.jsonl.gz',
  'aade5cbd89036e5be4191f6b8ae2a5a5f6fd08e8f2a6f89dcb2653ae6c122037');
const {total,windows:expected}=result.bodies.living;
const arms=Object.keys(total);
const names=['stableA','away','stableB','return','hold','sensor','strategy'];
const zeros=()=>Array(24).fill(0);
const entries=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const windows=entries(names,()=>entries(arms,()=>({correct:zeros(),switches:zeros(),delay:0})));
const keys=entries(names,()=>new Set());
const sum=xs=>xs.reduce((s,x)=>s+x,0);

// Same seven windows as reflection/d8/d8score.py. Reuse the common outward
// transition once, from the return fork. Count previous-mode changes even
// on the first tick of a window. Delay counts a miss as 24 encounters.
for await(const line of createInterface({input:Readable.from([raw]).pipe(createGunzip())})){
  const world=JSON.parse(line);
  if(world.body!=='living')continue;
  const {fork,first,second,origin,events,seed}=world;
  const blocks=fork==='stable' ? [['stableA',first,origin],['stableB',second,world.final]]
    :fork==='return' ? [['away',first,1-origin],['return',second,world.final]]
    :[[fork,second,world.final]];
  for(const [window,at,goal] of blocks){
    const rows=events.slice(at,at+24);
    assert.equal(rows.length,24);
    assert(!keys[window].has(seed));
    keys[window].add(seed);
    for(const key of arms){
      const slot=windows[window][key];
      const goals=rows.map(({arms,truth},i)=>{
        const [mode,answer,,,scores]=arms[key];
        slot.correct[i]+=Number(answer===truth);
        slot.switches[i]+=Number(mode!==scores[4]);
        return mode===goal;
      });
      const start=goals.findIndex((r,i)=>r&&goals[i+1]&&goals[i+2]);
      slot.delay+=start<0 ? 24 : start;
    }
  }
}
for(const name of names){
  assert.equal(keys[name].size,64);
  for(const key of arms){
    const {correct,switches,delay}=windows[name][key],ref=expected[name][key];
    assert.equal(sum(correct),ref.correct);
    assert.equal(sum(switches),ref.switches);
    assert.equal(delay,ref.delay);
    assert.equal(4*sum(correct)-sum(switches),ref.quarters);
  }
}
for(const key of arms){
  const units=names.map(n=>expected[n][key].quarters);
  assert.equal(sum(units),total[key].quarters);
}

const findings=pinned('DO17','developmental-organism','34c0893adaa53147a01348ace1a9db63c9f8bdd0',
  'do17/evaluation/summary.json','104b3086db8c3e3cce38ef19ec82cc30cc88b3d174fa087db290526e4149bee0');
const pairs=entries([8,16],resolution=>{
  const group=findings.cases.filter(c=>c.sub===resolution).sort((a,b)=>a.seed-b.seed);
  assert.equal(group.length,24);
  return entries(['decoded','tangent'],tap=>entries(['living','birth','fixed','packet'],writer=>{
    const totals=kind=>[0,12].map(start=>sum(group.slice(start,start+12).map(row=>
      row.table[['balanced','living',tap,writer,kind].join('/')].joint.length)));
    return {held:totals('held'),original:totals('original')};
  }));
});
const c1=pinned('C1','living-mind','45e90f7583eb096205e413adf2f06c91bd2b702f',
  'results/unification_c1_c4_self_inner_receipt.json',
  'd2d51cf85c1ed54fe3b26cabf6ab65734bbd4b2a02e5fa538de65e460038a1d0').c1_experience_circulation;
const z=pinned('ZeroNN','platonic-manifolds','c5044c15453744955001c63ba06128055f69c7fc',
  'experiments/hypothesis_directed_v17/receipts/hypothesis_directed_v17_confirmatory_20261214T182738Z_15f9a1591303.json',
  '82f99b9868b2bd8f8a2a59a9f67a2109ca3a1fb7797a79b873d594ac7ebfcdc6').evaluation;
const a=pinned('FoldCore','coherence-llm','c365f413f1e893261999912e7b8c5b48920c840e',
  'results/organism_preservation_main.json',
  '6fa351a15403b83b9a4ad84ffdb414a09f08e3d53e0f5678b414d47d53e29d75').summary;

const evidence={
  schema:'genesis.mind/1',tier:'PRELIMINARY / EXPLORATORY',
  attribution:'Project 89 · Coherence Core, Developmental Organism, Living Mind, Platonic Manifolds and Coherence LLM. Numerical aggregates. See provenance for the corresponding experiments.',
  D8:{
    story:'Giving earlier evidence a vote helped on return. The Markov filter earned more overall.',
    verdict:result.verdict,passed:Object.values(result.gate).filter(Boolean).length,tests:Object.keys(result.gate).length,
    worlds:64,encounters:24,switchCost:.25,
    scope:'Living body only. Seven aligned windows on matched branches. Each correct and switches cell counts one encounter across all worlds. Delay sums the first position of three consecutive intended modes, counting a miss as 24.',
    windows
  },
  DO17:{
    story:'The held rule did not improve joint pair counts on the living recipient.',
    order:findings.order.verdict,writer:findings.writer.verdict,
    scope:'Joint pairs per block of 36, at eight and sixteen substeps. Original and held rules use the same evaluation histories.',
    pairs
  },
  C1:{
    story:'A matched static sensor also recognized 26 queries. Requiring the motion gate changed what that control could report.',
    worlds:c1.n_worlds,intact:c1.intact_recognition,coldFalsePositives:c1.cold_false_positives,
    staticWithVeto:c1.cut_static_sensor_under_mgate_enforcement.target_hits,
    matchedStaticWithoutGeometryFingerprint:c1.matched_control_static_sensor_no_geo_fp.target_hits,
    trajectoryRemoved:c1.cut_trajectory_geometry.target_hits
  },
  ZeroNN:{
    story:'The v17 test missed the overall localized advantage over both quiet and uniform sensing.',
    passed:z.n_hypotheses_passed,tests:z.n_hypotheses_total,results:z.hypotheses,
    scope:'Family 2. Mean pair accuracy across 20 worlds with the four-step directed, quiet, uniform and static controls.',
    pairAccuracy:entries(['clean','sym_10e3','online_55e3'],regime=>{
      const m=z.family2_summary.by_noise[regime];
      return {directed:m.mean_pair_directed_b1_m4_acc,uniform:m.mean_pair_uniform_matched_b1_m4_acc,
        quiet:m.mean_pair_quiet_matched_8steps_acc,static:m.mean_pair_static_dK0_directed_b1_m4_acc};
    })
  },
  FoldCore:{
    story:'Full restoration preserved every measured chiral choice, including incorrect choices. Quantized links changed the later geometry.',
    worlds:a.worlds,trials:a.trials,correctAtWake:a.chiral,correctAfterEight:a.continued,correctAfterClearingA:a.erased,
    variants:entries(['live','live8'],key=>{
      const v=a.arms[key];
      return {agreement:v.chiral_agreement,continuedAgreement:v.continued_agreement,
        meanStoredBytes:v.saved_bytes,maximumCoordinateErrorAfterEight:v.max_next_Z};
    })
  },
  provenance
};
const bytes=JSON.stringify(evidence)+'\n';
const sha=hash(bytes);
const output=new URL('../public/data/genesis/mind.json',import.meta.url);
const digest=new URL('mind.json.sha256',output);
const write=process.argv.includes('--write');
for(const [path,payload] of [[output,bytes],[digest,sha+'  mind.json\n']]){
  if(write)writeFileSync(path,payload);
  else assert.equal(readFileSync(path,'utf8'),payload);
}
console.log(write?'Generated':'Verified','mind.json',Buffer.byteLength(bytes),'bytes',sha);
