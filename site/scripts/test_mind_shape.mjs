import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {camera,cloud,DAMPING,DURATION,flatFrame,globeFrame,PUSH,RATE,
  response,returnedAngle} from '../src/labs/mind-shape/geometry.js';
import {calibrationRows,countGroups,gates,sleepRows} from '../src/labs/mind-shape/records.js';
import {Trial} from '../src/js/genesis/engine.js';
import {readLink} from '../src/js/genesis/links.js';
import {N} from '../src/js/genesis/mind/garden.js';
import {response as responseLab} from '../src/js/genesis/awareness/response.js';
import {commutator} from '../src/js/genesis/awareness/commutator.js';
import {touchRun,siteAt,genesisURL,touchAngle,tickAt,finalTick} from '../src/js/mind/touch.js';
import {orders,lastStep} from '../src/labs/mind-shape/orders.js';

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

test('The clock touched on screen is the clock used by the model, clockwise from noon',()=>{
  for(let i=0;i<N;i++) {
    const angle=2*Math.PI*i/N;
    assert.equal(siteAt(Math.sin(angle),-Math.cos(angle)),i+1);
  }
  for(let t=0;t<=finalTick;t++)assert.equal(tickAt(t/finalTick),t);
});

test('The diagrams use four actual Genesis histories, including an untreated twin on each side',()=>{
  for(const [site,radius,amplitude] of [[1,1,touchAngle],[32,0,touchAngle],[15,8,touchAngle],[7,4,0]]) {
    const run=touchRun({site,radius,amplitude});
    const {row,pause}=readLink(genesisURL('response',0,'cut',{site,radius,amplitude}));
    const trial=new Trial(responseLab,row.trial,{bytes:0});
    assert.ok(pause && row.view==='cut' && !trial.params.fixed);
    const initial=trial.state.arms[0].ring.slice();
    assert.equal(run.frames.length,finalTick+1);
    assert.deepEqual(run.before.intact.phase,run.before.broken.phase);
    assert.deepEqual(run.before.intact.phase,run.frames[0].intact.twin);
    assert.equal(run.before.reach,0);
    assert.equal(run.before.severed,0);
    for(const [t,frame] of run.frames.entries()) {
      if(t)trial.advance();
      const {arms}=trial.state;
      const {intact,broken}=frame;
      const sum=[0,0];
      for(const [k,pair] of [intact,broken].entries()) {
        assert.deepEqual(pair.phase,arms[2*k].theta);
        assert.deepEqual(pair.twin,arms[2*k+1].theta);
        for(let i=0;i<N;i++) {
          const theta=pair.phase[i],base=pair.twin[i];
          const chord2=(Math.cos(theta)-Math.cos(base))**2+(Math.sin(theta)-Math.sin(base))**2;
          close(pair.effect[i]**2,chord2);
          const steps=Math.abs(i+1-site);
          const distance=Math.min(steps,N-steps);
          if(distance>radius)sum[k]+=chord2;
          if(distance>t || !amplitude || (k && distance>radius))assert.equal(theta,base);
        }
      }
      for(const edge of run.breaks)for(const arm of arms.slice(2))assert.equal(arm.ring[edge],0);
      close(frame.reach,Math.sqrt(sum[0]/(N-2*radius-1)));
      assert.equal(frame.severed,0);
      if (t<=radius || !amplitude) assert.equal(frame.reach,0);
    }
    assert.notDeepEqual(trial.state.arms[0].ring,initial,'the intact links evolve');
    if (amplitude) assert.ok(run.frames.at(-1).reach>0);
    for(const tick of [0,85,finalTick]) {
      const link=genesisURL('response',tick,'signal',{site,radius,amplitude});
      const replay=new Trial(responseLab,readLink(link).row.trial);
      assert.equal(replay.tick,tick);
      assert.deepEqual(replay.state.signal,run.frames[tick].intact.effect);
      assert.equal(replay.read().reach,run.frames[tick].reach);
    }
  }
});

test('The order graph accounts for the wait, the baseline and all four single touches',()=>{
  const rms=a=>Math.hypot(...a)/Math.sqrt(a.length);
  for(const rule of ['living','linear','sine'])for(const lag of [0,1,18,32]) {
    const rows=orders(rule,lag);
    const url=genesisURL('sequence',lastStep,'signal',{rule,lag});
    const {row,pause}=readLink(url);
    assert.ok(pause && row.view==='signal');
    const trial=new Trial(commutator,row.trial,{defer:true,bytes:0});
    assert.equal(rows.length,lastStep+1);
    for(const [t,r] of rows.entries()) {
      if(t)trial.advance();
      const {site,arms}=trial.state;
      const [quiet,a,b,lateA,lateB,ab,ba]=arms.map(a=>a.chart);
      const extra=(both,first,second)=>both.map((v,k)=>(v-quiet[k])-(first[k]-quiet[k])-(second[k]-quiet[k]));
      const forward=extra(ab,a,lateB),back=extra(ba,b,lateA);
      assert.deepEqual(r.raw,[ab[site]-quiet[site],ba[site]-quiet[site]]);
      close(r.corrected[0],forward[site]);
      close(r.corrected[1],back[site]);
      close(r.naive,rms(delta(ab,ba)));
      close(r.contrast,rms(delta(forward,back)));
      assert.equal(r.jump,t===lag && t>0 ? trial.params.amplitude : 0);
      if(t<=lag || rule==='linear' || !lag) close(r.contrast,0,1e-12);
      if(rule==='linear')for(const v of r.corrected)close(v,0,1e-12);
      if(!lag)assert.equal(r.naive,0);
    }
    if (lag===18) {
      assert.ok(rows.at(-1).naive>.001);
      if(rule!=='linear')assert.ok(rows.at(-1).contrast>.001);
    }
    const direct=new Trial(commutator,row.trial);
    assert.equal(direct.tick,lastStep);
    assert.equal(direct.read().contrast,rows.at(-1).contrast);
  }
});

test('The circuit diagrams and the separate order task agree with the archived runs',()=>{
  const records=calibrationRows(calibration);
  for(const [label,self,all] of [
    ['Decoy_ReadOnly_SelfProbe',0,0],
    ['Decoy_Linear_Coupled_SelfLoop',20,0],
    ['Pos_LM_128Hz_Nominal',20,20],
  ]){
    const r=records.find(g=>g.label===label);
    assert.equal(r.decisions.length,20);
    const result=active=>countGroups([r],active).groups[0].passed.filter(Boolean).length;
    assert.equal(result(['S_pass']),self);
    assert.equal(result(gates),all);
    assert.equal(result(gates.filter(k=>k!==(self?'F_pass':'S_pass'))),20);
  }
  const feedForward=calibration.regimes.find(g=>g.label==='Decoy_FF_DAG_NonAbelian');
  assert.equal(feedForward.pass_counts.I_path,feedForward.n_seeds);
  assert.equal(feedForward.pass_counts.full4_L_C_S_F,0);
});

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

test('The essay and Genesis recount the same source files, seeds and decisions',()=>{
  const lab=JSON.parse(read('dist/data/genesis/awareness.json'));
  // The two readers can be built at different repo revisions. The actual
  // receipts, not the commit labels, must agree across the hand-off.
  for (const file of ['v09_oos_calibration_v2_summary.json','nhd_rem_summary.json']) {
    const digest=createHash('sha256').update(read('content/editions/geometry-of-consciousness/'+file)).digest('hex');
    assert.equal(lab.sources.find(r=>r.file.endsWith('/'+file)).sha256,digest);
  }
  assert.deepEqual(lab.bits,['L','late_C','S','F','I_path']);
  assert.equal(lab.synthetic.length,calibration.regimes.length);
  for (const group of calibration.regimes) {
    const entry=lab.synthetic.find(e=>e.model===group.label);
    assert.equal(entry.positive,group.expected_full4);
    assert.deepEqual(lab.seeds,group.per_seed.map(r=>r.seed));
    const bits=[...gates,'I_pass'];
    const encoded=group.per_seed.map(row=>bits.reduce((sum,bit,i)=>sum+(row[bit]?2**i:0),0));
    assert.deepEqual(entry.mask,encoded);
  }
  const sleep=record('nhd_rem_summary.json').brain_arm_anphy_clean8;
  assert.equal(lab.human.length,Object.keys(sleep).length);
  for(const item of lab.human) {
    const src=sleep[item.name];
    assert.deepEqual([item.wake,item.deep,item.rem,item.wakeOnly,item.survives],
      [src.raw_w_mean,src.raw_n3_mean,src.raw_r_mean,src.wake_only_O2,src.full_O3_survivor]);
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
  assert.match(html,/How far does the change travel/);
  for(const id of ['touch','whole-hands','order','return','circuits','recount','passive','journey','nudge'])
    assert.ok(html.includes('id="'+id+'"'),id);
  assert.match(html,/lti_superposition_perturbation_commutator_vanishes/);
  const page=read(base+'index.html').toString();
  for(const id of ['mindQuiet','mindBoth','mindEarly','mindLate','paired_extra','paired_reverse','order_gap'])
    assert.ok(page.includes('htmlData{symbol='+id+'}'),id);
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
