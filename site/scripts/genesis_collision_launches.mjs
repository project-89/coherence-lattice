// Compact the original two-resolution launch sweep for the in-browser map.
// The checked-in CSV remains byte-for-byte as written by the sweep script.
// Each encoded time is an exact count of integration steps, with the fine
// clock expressed relative to twice the nominal count to save transfer size.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const base=new URL('../public/data/genesis/',import.meta.url);
const digest=s=>createHash('sha256').update(s).digest('hex');
const check=process.argv.includes('--check');
const source=await readFile(new URL('launches.csv',base),'utf8');
const input=await readFile(new URL('collision.json',base),'utf8');
assert.equal(digest(source),'7b97042100e3c489b238c50329f79d7dea7970d6afd831f7e2992420378656ff');
assert.equal(digest(input),'96cdfb634c0c988f28cc154bdbeca5c97b1cec959f492169f6efbcae3630778c');

const incident=Array.from({length:41},(_,i)=>6+i*.5);
const vibration=Array.from({length:9},(_,i)=>i*.5);
const phase=Array.from({length:24},(_,i)=>i*15);
const isotope=['H','D'];
const counts=()=>({return:0,exchange:0,timeout:0,boundary:0});
const summary={shots:0,nominal:counts(),fine:counts(),differentExits:0,differentCrossings:0,
  recrossedReturns:0,maxDrift:[0,0]};
const codebook=[];
const slices=Object.fromEntries(isotope.map(atom=>[atom,
  vibration.map(v=>(v?phase:[0]).map(()=>({codes:'',steps:[],delta:[]})))
]));
const rows=source.trimEnd().split('\n');
assert.equal(rows[0],'incident,isotope,vibration,phase,exit,time,drift,crossings,fineExit,fineTime,fineDrift,fineCrossings');
for(const E of incident) for(const atom of isotope) for(const [i,v] of vibration.entries()) {
  for(const [j,row] of slices[atom][i].entries()) {
    const [e,a,w,p,exit,t,d,c,fineExit,ft,fd,fc]=rows[++summary.shots].split(',');
    assert.ok(+e===E && a===atom && +w===v && +p===phase[j]);
    assert.ok(exit in summary.nominal && fineExit in summary.fine);
    assert.ok([t,d,c,ft,fd,fc].every(n=>Number.isFinite(+n)));
    const steps=Math.round(+t/.01), fineSteps=Math.round(+ft/.005);
    assert.equal(steps*.01,+t);
    assert.equal(fineSteps*.005,+ft);
    const result={exit,fineExit,crossings:+c,fineCrossings:+fc};
    const k=codebook.findIndex(item=>item.exit===exit && item.fineExit===fineExit &&
      item.crossings===+c && item.fineCrossings===+fc);
    const key=k<0?codebook.push(result)-1:k;
    assert.ok(key<10);
    row.codes+=key;
    row.steps.push(steps);
    row.delta.push(fineSteps-2*steps);
    summary.nominal[exit]++;
    summary.fine[fineExit]++;
    if(exit!==fineExit) summary.differentExits++;
    if(c!==fc) summary.differentCrossings++;
    if(exit==='return' && +c>=2) summary.recrossedReturns++;
    summary.maxDrift[0]=Math.max(summary.maxDrift[0],+d);
    summary.maxDrift[1]=Math.max(summary.maxDrift[1],+fd);
  }
}
assert.equal(summary.shots,rows.length-1);
const data={
  provenance:{evidence:'PRELIMINARY / EXPLORATORY',source:'launches.csv',sha256:digest(source),
    input:'collision.json',inputSHA256:digest(input),sweep:'site/scripts/genesis_collision_sweep.mjs',
    build:'site/scripts/genesis_collision_launches.mjs',
    scope:'Unweighted classical collinear simulations on the sampled LP-096 R1 UHF surface. No reaction rate or experimental yield.'},
  axes:{incident,vibration,phase,isotope},
  units:{incident:'kcal/mol',vibration:'kcal/mol',phase:'degrees',time:'fs',maxDrift:'kcal/mol'},
  detector:{distance_bohr:JSON.parse(input).launch,limit_fs:72,step_fs:.01,fineStep_fs:.005},
  encoding:'slices[isotope][vibration index][phase index] has columns in increasing incident energy. Vibration zero has just phase zero. Each codes digit indexes codebook. Fine steps equal twice steps plus delta. CSV retains both energy drifts.',
  summary,codebook,slices,
};
const json=JSON.stringify(data)+'\n';
async function publish(name,body) {
  const file=new URL(name,base);
  if(check) assert.equal(await readFile(file,'utf8'),body,name+' needs regeneration');
  else await writeFile(file,body);
}
await publish('launches.csv.sha256',digest(source)+'  launches.csv\n');
await publish('launches.json',json);
await publish('launches.json.sha256',digest(json)+'  launches.json\n');
console.log({summary,codebook,bytes:Buffer.byteLength(json),sha256:digest(json)});
