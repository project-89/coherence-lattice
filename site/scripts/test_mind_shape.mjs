import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {camera,cloud,DAMPING,DURATION,flatFrame,globeFrame,PUSH,RATE,
  response,returnedAngle} from '../src/labs/mind-shape/geometry.js';
import {calibrationRows,countGroups,gates,sleepRows} from '../src/labs/mind-shape/records.js';

const read = name => readFileSync(new URL('../'+name,import.meta.url));
const record = name => JSON.parse(read('content/editions/geometry-of-consciousness/'+name));
const product=(a,b)=>a.reduce((acc,x,i)=>acc+x*b[i],0);
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const close = (a,b,e=1e-11) => assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);

test('The illustration has equal stationary covariance and opposite responses to the same nudge',()=>{
  const samples=cloud(560);
  for (const fn of [(x,y)=>x,(x,y)=>y,(x,y)=>x*y,(x,y)=>x*x-1,(x,y)=>y*y-1]) {
    close(samples.reduce((v,p)=>v+fn(...p),0)/samples.length,0);
  }
  for (const direction of [0,1.13,Math.PI,5.2]) {
    assert.deepEqual(response(0,-1,direction),response(0,1,direction));
    for(const sign of [-1,1]) {
      for(const time of [0,.065,.41,1.8,DURATION]) {
        const [x,y]=response(time,sign,direction);
        close(Math.hypot(x,y),PUSH*Math.exp(-DAMPING*time));
        // Verify the plotted mean against its differential equation.
        const h=1e-5;
        const [dx,dy]=delta(response(time+h,sign,direction),response(time-h,sign,direction));
        close(dx/(2*h),-DAMPING*x-sign*RATE*y,1e-8);
        close(dy/(2*h),-DAMPING*y+sign*RATE*x,1e-8);
      }
    }
  }
});

test('Parallel transport is continuous, unit and tangent, including both corners and the pole',()=>{
  for(let deg=20;deg<=125;deg+=5) for(const rev of [false,true]) {
    const w=deg*Math.PI/180, project=camera(w);
    close(returnedAngle(globeFrame,w,rev),rev?-w:w);
    close(returnedAngle(flatFrame,w,rev),0);
    const route=t=>globeFrame(t,w,rev);
    close(Math.hypot(...delta(route(0).p,route(1).p)),0);
    close(Math.hypot(...delta(route(0).v,[0,1,0])),0);
    for(const t of [1/3,2/3]) {
      for(const key of ['p','v']) close(Math.hypot(...delta(route(t-1e-9)[key],route(t+1e-9)[key])),0,2e-8);
    }
    for(let i=0;i<=60;i++){
      const t=i/60;
      const {p,v}=route(t);
      close(product(p,v),0);
      close(product(p,p),1);
      close(product(v,v),1);
      assert.ok(project(p)[2]>0,'all three legs stay visible');
      assert.deepEqual(flatFrame(t,w,rev).v,[1,0,0]);
      if (i%20!==0) {
        // Along a geodesic the transported vector's change is normal
        // to the sphere. This catches arrows that merely spin into place.
        const h=1e-5;
        const dv=delta(route(t+h).v,route(t-h).v).map(x=>x/(2*h));
        close(Math.hypot(...delta(dv,p.map(x=>x*product(p,dv)))),0,1e-8);
      }
    }
  }
});

const calibration=record('v09_oos_calibration_v2_summary.json');
test('The four-switch default agrees with every seeded decision and the frozen aggregate',()=>{
  const groups=calibrationRows(calibration);
  const {positive_total,decoy_total,standalone_and_conjunction:totals}=calibration.aggregate_confusion;
  const full=countGroups(groups);
  assert.deepEqual([full.hits,full.targets,full.alarms,full.decoys],[98,100,0,220]);
  assert.deepEqual([full.targets,full.decoys],[positive_total,decoy_total]);
  full.groups.forEach(({label,passed},i)=>{
    const r=calibration.regimes[i];
    assert.deepEqual(passed,r.per_seed.map(row=>row.full4_pass));
    assert.equal(passed.filter(Boolean).length,r.pass_counts.full4_L_C_S_F);
    if(r.expected_full4 && passed.includes(false)) assert.equal(label,'Pos_LM_OOS_WeakGain_HighNoise');
  });
  for (const [key,active] of [['full4',gates],['core3',gates.slice(0,3)],['S',[gates[2]]],
    ['F',[gates[3]]],['L',[gates[0]]],['late_C',[gates[1]]]]) {
    const tally=countGroups(groups,active);
    assert.deepEqual([tally.hits,tally.alarms],[totals[key].pos_hits,totals[key].decoy_fp]);
  }
  assert.notEqual(full.hits,totals.all5.pos_hits,'path competence is a separate axis');
});

test('Recounts keep all original rows, including imitations and the uninformative omission',()=>{
  const groups=calibrationRows(calibration);
  const omit=key=>countGroups(groups,gates.filter(k=>k!==key));
  const noOrder=omit('F_pass');
  assert.deepEqual(noOrder.groups.filter(g=>!g.target&&g.passed.some(Boolean)).map(g=>g.label),['Decoy_Linear_Coupled_SelfLoop']);
  assert.deepEqual(omit('late_C_pass'),countGroups(groups));
  for(const [key,yes,controls] of [['F_pass',99,20],['L_poised',98,19],['S_pass',99,41]]){
    const {hits,alarms}=omit(key);
    assert.deepEqual([hits,alarms],[yes,controls]);
  }
  for(let mask=0; mask<2**gates.length; mask++) {
    const keys=gates.filter((_,i)=>(1<<i)&mask);
    const tally=countGroups(groups,keys);
    assert.equal(tally.targets+tally.decoys,calibration.total_runs);
    if(!mask)assert.equal(tally.hits+tally.alarms,calibration.total_runs);
    else for(const key of keys) {
      const next=countGroups(groups,keys.filter(k=>key!==k));
      assert.ok(next.hits>=tally.hits && next.alarms>=tally.alarms);
    }
  }
});

test('The NHD-REM table counts candidate measures on existing data',()=>{
  const raw=record('nhd_rem_summary.json');
  const rows=sleepRows(raw);
  assert.equal(rows.length,16);
  assert.deepEqual(rows.filter(r=>r.keep).map(r=>r.name),raw.full_survivors);
  assert.deepEqual(raw.full_survivors,[]);
  const slope=rows.find(r=>r.name==='aperiodic_slope');
  assert.deepEqual(raw.wake_only_survivors,[slope.name]);
  assert.deepEqual([slope.wake,slope.rem],[10,9]);
  close(slope.fraction,.0925,.0001);
  assert.ok(rows.some(r=>r.fraction>=.5 && r.wake<10));
  assert.ok(rows.every(r=>r.wake<=12 && r.rem<=12));
});

test('The essay, manuscript, later ledger, protocol and simulation records stay separately inspectable',()=>{
  const html=read('dist/labs/what-shape-is-a-mind.html').toString();
  const base='dist/papers/geometry-of-consciousness/';
  const edition=JSON.parse(read(base+'edition.json'));
  assert.equal(edition.exhibit,'/labs/what-shape-is-a-mind.html');
  assert.match(edition.participate.find(t=>t.task==='Reproduce').prompt,/omit the order check/);
  const cover=read('dist/labs/mind-shape/cover.png');
  assert.deepEqual([cover.readUInt32BE(16),cover.readUInt32BE(20)],[1200,630]);
  assert.match(html, /Preprint v4\.0/);
  assert.match(html, /ledger through v4\.5/);
  assert.ok(html.includes('lyapunov_antisymmetric_drift_unidentifiable_from_static_cov'));
  assert.match(html,/Three experiments/);
  assert.ok(read(base+'index.html').toString().includes('labs/what-shape-is-a-mind.html'));
  for(const role of ['document','ledger','passive','calibration','protocol']) {
    const file=edition.files.find(row=>row.role===role);
    assert.ok(file,role);
    assert.ok(html.includes(role==='document'?'geometry-of-consciousness/read/':'files/'+file.file));
    assert.equal(createHash('sha256').update(read(base+'files/'+file.file)).digest('hex'),file.sha256);
  }
  for(const path of ['llms.txt','llms-full.txt','agents.txt','.well-known/agent.json']) {
    const text=read('dist/'+path).toString();
    assert.doesNotMatch(text,/0\/16.{0,24}blind human EEG|Preprint v4\.4/i);
  }
});
