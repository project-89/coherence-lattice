// Usage from the site workspace: node --test scripts/test_genesis_spacetime.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import katex from 'katex';
import instruments from '../src/js/genesis/spacetime/index.js';
import {Trial,defaults,series} from '../src/js/genesis/engine.js';
import {parseMath,mathOptions} from '../src/js/genesis/symbols.js';
import {exactResponse} from '../src/js/genesis/world/field.js';
import {W,H,N,weightedLaplacian,referenceK,stride,period} from '../src/js/genesis/spacetime/waves.js';
import {parametersAt} from '../src/js/genesis/spacetime/simplices.js';
import {compare,epoch} from '../src/js/genesis/spacetime/afterglow.js';
import {shape,evaluate} from '../src/js/genesis/spacetime/distance.js';
import {flight} from '../src/js/genesis/spacetime/flight.js';
import {diskIntersection,transferTable,orbitSample} from '../src/js/genesis/spacetime/lens.js';
import {pickClock} from '../src/js/genesis/spacetime/horizon.js';
import {critical,beacon,traceRay,limit90} from '../src/js/physics/black-holes-model.js';
import {packets,response,resolution} from '../src/js/genesis/spacetime/comb.js';
import * as cdtSource from './genesis_spacetime_cdt.mjs';
import * as desiSource from './genesis_spacetime_desi.mjs';
import * as echoSource from './genesis_spacetime_echoes.mjs';

const read=url=>JSON.parse(readFileSync(new URL(url,import.meta.url)));
const desi=read(desiSource.destination),archive=read(echoSource.destination),cdt=read(cdtSource.destination);
const firas=read('../public/data/physics/cosmic-dawn.json').channels;
const reference=read('../public/data/physics/spacetime.json');
const [ranging,simplices,afterglow,expansion,horizon,echoes]=instruments;
const near=(got,want,tol=1e-11)=>assert.ok(Math.abs(got-want)<tol,got+' differs from '+want);
const sum=a=>a.reduce((u,v)=>u+v,0);
const change=(trial,key,value)=>trial.apply({id:'param',key,value});
const point=(trial,view,x,y)=>trial.apply({id:'point',view,x,y});
await Promise.all(instruments.map(d=>d.prepare?.()));

test('Instrument guide, symbol annotations and exact public Lean references',()=>{
  assert.deepEqual(instruments.map(d=>d.id),['ranging','simplices','afterglow','expansion','horizon','echoes']);
  assert.deepEqual(instruments.map(d=>d.kind),['model','replay','hybrid','hybrid','reference','hybrid']);
  const registry=read('../src/data/lean_foundation.json');
  for(const d of instruments){
    assert.ok(d.steps.length>=3&&d.presets.length>1&&d.views.length>=3);
    assert.ok(d.science.method&&d.science.limits&&d.science.challenge);
    for(const {decl,rev,file,note} of d.science.proofs){
      const n=registry.nodes.find(r=>r.decl===decl);
      assert.ok(note&&n&&!n.sorry,decl);
      assert.equal(n.kind,'proven');
      assert.equal(n.source_file,file);
      assert.equal(rev,registry.meta.sha);
    }
    for(const [i,eq] of d.science.equations.entries()){
      const {tex,lexicon}=parseMath(d.id,i,eq);
      const html=katex.renderToString(tex,mathOptions);
      assert.equal(Object.keys(lexicon).length,Object.keys(eq.terms).length);
      for(const key of Object.keys(lexicon))assert.ok(html.includes('data-symbol="'+key+'"'));
    }
    for(const {url} of d.science.sources){
      const base=url.startsWith('/js/')?'../src':'../public';
      assert.ok(existsSync(new URL(base+url,import.meta.url)),url);
    }
  }
});

for(const d of instruments){
  test(d.id+' preserves measurements, samples, events, forks and checkpoint replay',()=>{
    for(const {params,events} of d.presets){
      const run=new Trial(d,{initial:params,events});
      run.seek(Math.min(18,d.end??18));
      assert.deepEqual(Object.keys(run.read()),Object.keys(d.metrics));
    }
    const trial=new Trial(d).seek(Math.min(122,d.end??122));
    const at=trial.tick;
    trial.apply({id:d.actions[0].id});
    const first=d.controls.find(c=>!c.restart);
    change(trial,first.id,first.options?.[0][0]??first.min);
    const checkpoint=trial.snapshot();
    const expected=structuredClone(trial.state);
    const output=trial.read();
    const table=d.rows(trial.state,trial.params);
    assert.ok(table.rows.length>0);
    for(const row of table.rows){
      assert.equal(row.length,table.columns.length);
      assert.ok(row.every(v=>v===null||typeof v==='string'||Number.isFinite(v)));
    }
    assert.ok(d.probe(trial.state,trial.params));
    const child=trial.fork();
    for(const [view] of d.views){
      point(child,view,.13,.61);
      child.read();
    }
    for(const {id} of d.actions){child.apply({id});child.read();}
    child.seek(Math.min(at+38,child.end));
    assert.deepEqual(trial.state,expected);
    assert.deepEqual(checkpoint,trial.snapshot());
    assert.deepEqual(new Trial(d,JSON.parse(JSON.stringify(child.snapshot()))).state,child.state);
    assert.deepEqual(trial.seek(0).seek(at).state,expected);
    assert.deepEqual(Array.from(series(d,checkpoint,31)).at(-1),{tick:at,...output});
  });
}

test('Matched link control and localized causal wave on the quiet field',()=>{
  near(exactResponse(referenceK),referenceK/4,1e-9);
  assert.ok(stride*Math.sqrt(8*referenceK)<2);
  const trial=new Trial(ranging,{initial:{drive:0}});
  const s=trial.state;
  const lap=new Float64Array(N);
  weightedLaplacian(s.live.f,s.live.q,lap);
  near(sum(lap),0);
  assert.equal(s.live.q[s.source],1);
  assert.equal(s.live.q[s.target],0);
  // The compact initial support reaches at most four sites from the origin.
  trial.seek(57);
  assert.equal(trial.read().pulse,0);
  assert.equal(trial.read().live,null);
  trial.seek(220);
  near(trial.read().live,31.902532018787173);
  assert.equal(trial.read().delay,0);
  assert.deepEqual(s.live.q,s.fixed.q);
  assert.deepEqual(s.live.f.east,s.fixed.f.east);
  trial.seek(period);
  assert.ok(trial.read().live>0);
  trial.advance();
  assert.equal(trial.read().elapsed,stride);
  assert.equal(trial.read().live,null);
});

test('Live detuning delays the first crossing in the default seeded trial',()=>{
  const trial=new Trial(ranging);
  const {state:s,params:p}=trial;
  const threshold=p.threshold,found={};
  assert.ok(trial.read().center<referenceK);
  assert.deepEqual(s.live.f.speed,s.fixed.f.speed);
  for(let tick=1;tick<=220;tick++){
    const old=trial.read();
    trial.advance();
    const now=trial.read();
    for(const [arm,key] of [['live','pulse'],['fixed','control']]){
      if(found[arm]||Math.abs(now[key])<threshold)continue;
      const t=(Math.sign(now[key])*threshold-old[key])/(now[key]-old[key]);
      found[arm]=stride*(tick-1+t);
      near(now[arm],found[arm]);
    }
  }
  near(trial.read().delay,found.live-found.fixed);
  near(trial.read().delay,12.111637812620305,1e-7);
  const old=s.live.f.t;
  trial.apply({id:'ping'});
  assert.equal(s.live.f.t,old);
  assert.equal(trial.read().elapsed,0);
  const profile=Array.from({length:32},(_,i)=>i/16-1);
  const imported=new Trial(ranging,{carry:{family:'pulse',order:.34,profile},initial:{drive:0,prepare:0}});
  const {live,fixed}=imported.state;
  assert.deepEqual(live.f.phase,fixed.f.phase);
  for(let i=0;i<N;i++){
    const onRow=Math.floor(i/W)===Math.floor(H/2);
    const k=Math.floor((i%W+.5)*32/W);
    near(live.f.phase[i],onRow?profile[k]*Math.PI:0);
  }
  assert.equal(imported.transfer().profile.length,32);
});

test('Stereo maps launch, detections and beacon redshift without changing the trial',()=>{
  const q=new Trial(ranging);
  const tones=()=>ranging.sound(q.state);
  assert.deepEqual(tones().map(v=>v.level),[1,0,0]);
  q.seek(139);
  assert.ok(tones()[1].level>.8&&tones()[1].pan<0);
  assert.equal(tones()[2].level,0);
  q.seek(192);
  assert.ok(tones()[2].level>.8&&tones()[2].pan>0);
  const t=new Trial(horizon).seek(100);
  const [sent,received]=horizon.sound(t.state);
  near(received.hz/sent.hz,t.read().ratio/100);
  assert.deepEqual(horizon.sound(t.seek(300).state),[]);
});

test('CDT parameter reconstruction, separate controls and the collapsed counterexample',()=>{
  const count=key=>cdt.runs.filter(row=>row[key].score>.94).length;
  assert.equal(count('live'),2);
  assert.equal(count('control'),1);
  for(const [i,run] of cdt.runs.entries()){
    const other=reference.runs[i];
    assert.equal(run.start,other.start);assert.equal(run.rep,other.rep);
    assert.equal(run.control.score,other.fixedScore);
    assert.deepEqual(run.live.epochs[0].slice(0,2),run.frozen.epochs[0].slice(0,2));
    for(const key of ['live','frozen']){
      const arm=run[key];
      assert.equal(arm.volume.length,40);
      assert.equal(arm.epochs.length,85);
      for(const [j,row] of arm.epochs.entries()){
        const {kappa,delta}=parametersAt(row);
        const [a,b]=other.trace[key==='live'?j:0];
        near(kappa,a);near(delta,b);
      }
      near(sum(arm.epochs.slice(56).map(v=>v[3]))/29,arm.vertex);
    }
  }
  const frozen=new Trial(simplices,{initial:{run:'0',arm:'frozen'}});
  frozen.apply({id:'peak'});
  assert.ok(frozen.read().share>94&&frozen.read().score>.9999);
  assert.equal(cdt.runs[0].frozen.phase,'PHASE_B');
  const v=frozen.read().count;
  frozen.seek(84);
  assert.equal(frozen.read().count,v);
  assert.notEqual(frozen.read().rolling,frozen.read().score);
});

test('FIRAS channel residuals and temperature stretch keep distinct calibrations',()=>{
  const p=defaults(afterglow);
  for(const tick of [0,127,272,540]){
    const {temp,stretch,wavelength}=epoch(tick,p);
    near(temp*stretch,2997.5);
    near(wavelength,stretch);
  }
  assert.equal(firas.length,43);
  const base=compare(1),hot=compare(1.0001);
  near(base.temp,2.725);
  near(base.rms,Math.sqrt(sum(firas.map(([, ,r,s])=>(r/s)**2))/43));
  assert.ok(hot.rms>38);
  const c=299792458,h=6.62607015e-34,k=1.380649e-23;
  for(const [i,[w,,r,s]] of firas.entries()){
    // Wavenumber is in reciprocal centimetres. Convert the difference
    // directly to kJy per steradian, independently of the renderer.
    const n=100*w;
    const radiance=T=>2*h*c*n**3*1e23/(Math.exp(h*n*c/(k*T))-1);
    near(hot.rows[i].pull,(r-radiance(hot.temp)+radiance(2.725))/s,1e-8);
  }
});

test('DESI distances, reversed last pair, analytic scale minimum and equal products',()=>{
  const p=defaults(expansion);
  const matterOnly={...p,matter:1};
  const {DM,DH,DV,lookback}=shape(2.33,matterOnly);
  near(DM,2*(1-1/Math.sqrt(3.33)),3e-7);
  near(DH,3.33**-1.5);
  near(lookback,2*(1-DH)/3,9e-7);
  near(DV**3,2.33*DM*DM*DH);
  const fit=evaluate(desi,p),C=desi.covariance;
  assert.equal(fit.bins.length,7);
  assert.equal(fit.samples.length,13);
  assert.deepEqual(fit.samples.slice(-2).map(q=>q.kind),['DH','DM']);
  const error=fit.samples.map(q=>q.predicted-q.value);
  // Independent inverse in each supplied block, in native row order.
  let chi=error[0]**2/C[0][0];
  for(let i=1;i<13;i+=2){
    const a=C[i][i],b=C[i][i+1],d=C[i+1][i+1],x=error[i],y=error[i+1];
    chi+=(d*x*x-2*b*x*y+a*y*y)/(a*d-b*b);
  }
  near(fit.chi,chi);
  near(fit.chi,30.735241785288828);
  near(fit.best,14.15425922221976);
  assert.deepEqual(evaluate(desi,{...p,hubble:70,ruler:150}),evaluate(desi,{...p,hubble:75,ruler:140}));
  const scale=evaluate(desi,{...p,profile:true,hubble:80,ruler:165});
  near(scale.chi,fit.best);
  assert.notEqual(scale.inputChi,fit.chi);
  const ruler=299792.458/(p.hubble*fit.optimal);
  for(const delta of [-.01,.01])assert.ok(evaluate(desi,{...p,ruler:ruler+delta}).chi>fit.best);
});

test('Radial light travels locally inward across a cosmological distance turn',()=>{
  const t=new Trial(expansion,{initial:{sample:7}});
  const initial=t.read();
  near(initial.lightZ,2.33);assert.ok(initial.drift>0);
  const snapshot=u=>flight({...t.state,held:u},t.params);
  for(const fraction of [.1,.4,.8]){
    const q=snapshot(fraction),a=snapshot(fraction-.0001),b=snapshot(fraction+.0001);
    near((b.D-a.D)/(b.elapsed-a.elapsed),q.drift,1e-6);
    near(q.drift-q.D/q.DH,-1);
  }
  t.apply({id:'farthest'});
  near(t.read().lightZ,1.587997,1e-6);
  near(t.read().drift,0,1e-9);
  assert.ok(t.read().separation>initial.separation);
  t.apply({id:'launch'});t.seek(300);
  near(t.read().separation,0);near(t.read().drift,-1);
  change(t,'sample',1);
  assert.equal(t.read().turn,null);assert.ok(t.read().drift<0);
});

test('Schwarzschild ray table agrees with fine integration across both sides of the shadow',()=>{
  near(critical,1.5*Math.sqrt(3));
  const table=transferTable();
  for(const b of [1.8,2.59,2.5981,2.599,2.61,2.8,5,10,40,80,165]){
    const ray=traceRay(b,.0006);
    const {asymptote}=diskIntersection(b,0,.25,table);
    if(b<critical)assert.equal(asymptote,null);
    else near(asymptote,ray.phi,b<2.599?.003:b<2.61?.0005:b<=2.61?.0001:.00001);
    for(const q of ray.points.filter((_,i)=>!(i%400))){
      near(q.v**2+q.u**2*(1-q.u),1/b**2,1e-9);
      if(q.phi<Math.PI&&q.u<.75)near(orbitSample(table,b,q.phi,[])[0],q.u,.001);
    }
  }
  const approaching=diskIntersection(-5,0,.25),receding=diskIntersection(5,0,.25);
  near(approaching.hits[0].r,receding.hits[0].r);
  assert.ok(approaching.hits[0].shift>1&&receding.hits[0].shift<1);
  const trial=new Trial(horizon);
  for(const [b,expected] of [[0,'capture'],[2.598,'capture'],[2.599,'escape']]){
    change(trial,'impact',b);
    assert.equal(trial.state.outcome,expected);
    assert.ok(horizon.rows(trial.state).rows.length>20);
  }
  trial.apply({id:'edge'});
  assert.equal(trial.state.outcome,'critical');
  assert.equal(trial.read().closest,1.5);
  change(trial,'impact',5);
  const left=trial.read();
  trial.apply({id:'mirror'});
  near(trial.read().radius,left.radius);
  assert.ok(left.shift>1&&trial.read().shift<1);
  change(trial,'emission','even');assert.equal(trial.read().shift,1);
  change(trial,'emission','sky');assert.equal(trial.read().radius,null);
});

test('Corresponding pulses invert on each clock and the horizon has no arrival',()=>{
  const x=t=>.09+.82*t/21;
  for(let j=0;j<=20;j++){
    const f=j/20,b=beacon(f);
    near(pickClock(x(b.proper),.49),f);
    if(j===20)continue;
    near(pickClock(x(b.arrival),.78),f);
    if(j===0)continue;
    const dt=1e-6,a=beacon(f-dt),z=beacon(f+dt);
    near((z.proper-a.proper)/(z.arrival-a.arrival),b.ratio,1e-8);
  }
  const trial=new Trial(horizon).seek(300);
  assert.equal(trial.read().arrival,null);
  assert.equal(trial.read().ratio,0);
  near(trial.read().onboard,.009850981896*30*14/3);
  trial.apply({id:'drop'});
  near(trial.read().ratio,50);
  point(trial,'clock',.5,.6);
  trial.seek(401);
  near(trial.state.fall,.5);
});

test('Echo recovery limits use measured injections and stay separate from the wave example',()=>{
  for(const [n,group] of Object.entries(archive.cohorts)){
    assert.equal(group.events.length,+n);
    assert.equal(Object.keys(group.arms).length,4);
    for(const arm of Object.values(group.arms)){
      assert.equal(arm.trials,500);
      assert.equal(arm.survival.length,+n);
      assert.equal(arm.centroidHz.length,+n);
      assert.equal(+limit90(arm.curve).toFixed(4),arm.limit90);
      for(const [,f] of arm.curve)near(f*arm.trials,Math.round(f*arm.trials));
    }
  }
  const trial=new Trial(echoes);
  near(trial.read().local,.752);near(trial.read().limit,18.32);
  near(trial.read().sampled,12);assert.equal(trial.read().count,355);
  const {delay}=trial.read();
  change(trial,'template','GW250114_082203');
  near(trial.read().limit,18.32);assert.notEqual(trial.read().delay,delay);
  change(trial,'filter','flat');
  near(trial.read().local,.636);near(trial.read().limit,5.9);
  near(trial.read().sampled,11);
  for(const t of Object.values(archive.templates)){
    const flat=packets(t,'inf'),thermal=packets(t,1);
    assert.deepEqual(flat.peaks,[1,1,-.5,.25]);
    assert.ok(thermal.peaks[1]>0&&thermal.peaks[1]<1);
    assert.equal(response(thermal.q.corotation,thermal.q,1),1);
    for(let j=0;j<4;j++){
      near(thermal.waves[j][resolution/2],thermal.peaks[j]);
      near(thermal.waves[j][16],thermal.waves[j][resolution-16]);
    }
  }
  point(trial,'train',.5,.2);
  trial.seek(200);near(trial.read().offset,0);near(trial.read().sample,trial.read().peak);
});

for(const [name,source,doc,inputs] of [
  ['CDT',cdtSource,cdt,cdt.sources],
  ['GWOSC',echoSource,archive,[archive.source]]
]){
  test(name+' public extract reproduces from the local pinned inputs',()=>{
    const missing=inputs.map(({path})=>path).filter(path=>!existsSync(new URL('../../'+path,import.meta.url)));
    assert.ok(missing.length===0,name+': missing pinned Foundation source files: '+missing.join(', ')+'. Run "make init-all" (or "make init-platonic") from the repository root to initialize the foundation submodule, then rerun this test.');
    assert.deepEqual(source.extract(),doc);
  });
}

test('DESI public extract reproduces from the local pinned inputs',t=>{
  const fileUrl=path=>new URL('../../'+path,import.meta.url);
  const digest=url=>createHash('sha256').update(readFileSync(url)).digest('hex');
  const missingReceipts=desi.sources.map(({path})=>path).filter(path=>!existsSync(fileUrl(path)));
  assert.ok(missingReceipts.length===0,'DESI: missing pinned Foundation receipt files: '+missingReceipts.join(', ')+'. Run "make init-all" (or "make init-platonic") from the repository root to initialize the foundation submodule, then rerun this test.');
  const covInput=desi.inputs.find(({path})=>path.endsWith('desi_dr2_bao_cov.txt'));
  assert.ok(covInput,'DESI: published extract does not record desi_dr2_bao_cov.txt');
  if(existsSync(fileUrl(covInput.path))){
    assert.deepEqual(desiSource.extract(),desi);
  }else{
    const receipts=desi.sources.map(({path,sha256})=>{
      const bytes=readFileSync(fileUrl(path));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256,'DESI: pinned receipt hash mismatch: '+path);
      return JSON.parse(bytes);
    });
    const [audit,provenance]=receipts;
    const data=audit.datasets.desi_dr2_bao;
    const hashes=provenance.datasets_and_sha256_provenance.file_sha256_hashes;
    const base='foundation/experiments/lattice_physics/';
    const expectedInputs=[
      {path:base+data.file_mean,sha256:hashes['desi_dr2_bao_mean.txt']},
      {path:base+data.file_cov,sha256:hashes['desi_dr2_bao_cov.txt']}
    ];
    assert.deepEqual(desi.inputs,expectedInputs,'DESI: published extract does not record the pinned input paths/hashes');
    const missingInputs=[];
    for(const {path,sha256} of desi.inputs){
      const url=fileUrl(path);
      if(existsSync(url))assert.equal(digest(url),sha256,'DESI: pinned input hash mismatch: '+path);
      else missingInputs.push(path);
    }
    assert.ok(missingInputs.includes(covInput.path),'DESI: expected covariance input to be missing: '+covInput.path);
    assert.equal(desi.foundation,'b107e4a45491b6edac783beb133bed789a19843d');
    assert.deepEqual(desi.columns,['effective_redshift','distance','value_in_drag_radii']);
    assert.equal(desi.rows.length,data.n_points);
    assert.equal(desi.rows.length,13);
    const C=desi.covariance;
    assert.equal(C.length,desi.rows.length);
    for(let i=0;i<C.length;i++){
      assert.equal(C[i].length,C.length);
      const [redshift,distance,value]=desi.rows[i];
      assert.equal(redshift,data.redshifts[i]);
      assert.equal(distance,data.quantities[i].slice(0,2));
      assert.equal(value,data.values[i]);
      assert.ok(Number.isFinite(C[i][i])&&C[i][i]>0,'DESI: covariance diagonal must be finite and positive at '+i);
      near(Math.sqrt(C[i][i]),data.errors[i]);
      for(let j=0;j<C.length;j++){
        assert.ok(Number.isFinite(C[i][j]),'DESI: covariance entry must be finite at '+i+','+j);
        assert.equal(C[i][j],C[j][i],'DESI: covariance must be symmetric at '+i+','+j);
      }
    }
    t.diagnostic('DESI byte-level covariance reproduction is unavailable at pinned Foundation revision '+desi.foundation+': '+missingInputs.join(', ')+' are absent upstream. Verified the pinned receipt and input hashes, receipt means, and the published '+C.length+'x'+C.length+' covariance structure instead.');
  }
});
