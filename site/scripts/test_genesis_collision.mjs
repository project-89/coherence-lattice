import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import katex from 'katex';
import {Trial,defaults} from '../src/js/genesis/engine.js';
import {parseMath,mathOptions} from '../src/js/genesis/symbols.js';
import {readData,HARTREE_KCAL} from '../src/js/genesis/matter/physics.js';
import collision from '../src/js/genesis/collision/index.js';
import {makeSurface} from '../src/js/genesis/collision/surface.js';
import {projector,spatialDensity} from '../src/js/genesis/collision/density.js';
import {fieldSampler,interpolate,probeRay,rayPoint,viewOf} from '../src/js/genesis/collision/volume-field.js';
import {launch,advance,separation,kinetic} from '../src/js/genesis/collision/dynamics.js';
import {makeArchive} from '../src/js/genesis/collision/launches.js';
import {outcomeLayout} from '../src/js/genesis/collision/outcomes.js';

const [scene]=collision;
await scene.prepare();
const data=await readData('genesis/collision');
const archive=await readData('genesis/matter-reactions');
const launches=await readData('genesis/launches');
const lookup=makeArchive(launches);
const surface=makeSurface(data), field=surface.field, density=projector(surface);
const local=spatialDensity(surface);
const run=(initial={},tick=scene.end)=>new Trial(scene,{initial}).seek(tick);
const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,a+' differs from '+b+' by more than '+tol);
const phi=(phase,extra={})=>({incident:15,vibration:4,phase,...extra});

test('The published grid and its R1 anchors have explicit, separate provenance',async()=>{
  const dir=new URL('../public/data/genesis/',import.meta.url);
  const bytes=await readFile(new URL('collision.json',dir));
  const digest=createHash('sha256').update(bytes).digest('hex');
  assert.equal(await readFile(new URL('collision.json.sha256',dir),'utf8'),digest+'  collision.json\n');
  const p=data.provenance;
  assert.equal(p.revision,'8991bf39354599224e3a1d93f606bccffdbddafa');
  assert.equal(p.runRevision,'1d9a7e934b4c998e0eb4cafa3f4f8e416b0c2757');
  assert.deepEqual(p.sha256,archive.provenance.sha256);
  assert.equal(p.evidence,'PRELIMINARY / EXPLORATORY');
  assert.equal(p.gates.G07_T1A_all_R_singlet_bridge_vs_triplet_He2_Pauli,false);
  assert.equal(data.grid.length,3195);
  assert.equal(data.density.count,828);
  const {stats,columns,offgrid}=data.checks;
  assert.ok(stats.maxSCF<=1e-10 && stats.maxCountError<1e-10 && stats.maxNetGradient<1e-10);
  assert.ok(stats.maxTransverseP<1e-10 && stats.maxSpinSquared>.75);
  const row=archive.paths.R1;
  assert.equal(columns.length,row.images.length);
  assert.equal(data.saddle_kcal,row.barrier_kcal);
  assert.equal(data.QMC_kcal,row.lit_QMC_barrier_kcal);
  for(const [i,img] of row.images.entries()) {
    const [a,b,v,,,c1,c2]=offgrid[i];
    close(img.r_break,a);close(img.r_form,b);
    close((img.E-data.reference_Eh)*HARTREE_KCAL,v,1e-7);
    close(img.break.c_AB,c1,1e-7);close(img.form.c_AB,c2,1e-7);
  }
});

test('The potential interpolates the knots, reflects and recovers the saddle curvature signs',()=>{
  let n=0;
  for(let i=0;i<=data.shortIndex;i++) for(let j=i;j<data.knots.length;j++){
    const a=data.knots[i], b=data.knots[j];
    const f=field(a,b), g=field(b,a), row=data.grid[n++];
    Object.values(f).forEach((v,k)=>close(v,row[k],1e-9));
    close(f.V,g.V,1e-9);close(f.da,g.db,1e-9);close(f.c1,g.c2,1e-9);
  }
  assert.equal(field(.8,1.5),null);
  assert.equal(field(2.3,2.3),null);
  assert.equal(field(1.4,7.03),null);
  let l=1.72,r=1.85;
  for(let i=0;i<48;i++){
    const mid=(l+r)/2;
    if(field(mid,mid).da>0) r=mid; else l=mid;
  }
  const m=(l+r)/2, f=field(m,m);
  close(f.V,data.saddle_kcal,3e-6);
  close(f.da,0,1e-9);close(f.db,0,1e-9);
  for(const u of data.saddle) close(m,u,3e-5);
  for(const eps of [.005,-.005]){
    assert.ok(field(m+eps,m+eps).V>f.V);
    assert.ok(field(m+eps,m-eps).V<f.V);
  }
});

test('Interpolated slopes are derivatives of V and agree with independent C99 gradients',()=>{
  const h=1e-5;
  for(const [a,b,v,da,db,c1,c2,spin] of data.checks.offgrid){
    const f=field(a,b), g=field(b,a);
    close(f.V,v,8.3e-5);close(f.da,da,.0054);close(f.db,db,.0054);
    close(f.c1,c1,.00035);close(f.c2,c2,.00035);close(f.spin,spin,.00061);
    close(f.V,g.V,1e-10);close(f.da,g.db,1e-10);close(f.c1,g.c2);
    close((field(a+h,b).V-field(a-h,b).V)/(2*h),f.da,1e-6);
    close((field(a,b+h).V-field(a,b-h).V)/(2*h),f.db,1e-6);
  }
});

test('Electron columns agree with independent quadrature, conserve population approximately and reflect p orbitals',()=>{
  for(const [i,values] of data.checks.columns.entries()){
    const [a,b]=data.checks.offgrid[i];
    const f=density.section([-a,0,b]), g=density.section([-b,0,a]);
    for(const [j,[z,r]] of [[0,0],[-a/2,0],[b/2,.4]].entries()) {
      close(f.sample(z,r),values[j],.00012);
      close(f.sample(z,r),g.sample(-z,r),1e-10);
    }
  }
  // Integrate the screen observable in the two remaining coordinates.
  for(const [a,b] of [data.saddle,[1.38436,5.90781],[5.5,1.414]]){
    const f=density.section([-a,0,b]);
    const radial=Array.from({length:100},(_,j)=>density.radial((j+.5)*.08));
    let count=0;
    for(let i=-175;i<175;i++){
      const coeff=f.axial((i+.5)*.08);
      for(const radialLine of radial) for(let k=0;k<density.n;k++) count+=coeff[k]*radialLine[k]*.08*.08*2;
    }
    close(count,3,.0005);
  }
});

test('Local 3D density equals the full orbital contraction and integrates to the independent columns',()=>{
  for(const [i,values] of data.checks.columns.entries()) {
    const [a,b]=data.checks.offgrid[i], x=[-a,0,b];
    const P=surface.matrix(a,b), section=local.section(x), projected=density.section(x);
    // Evaluate all nine contracted AOs in Cartesian coordinates, without
    // combining primitive pairs or invoking the renderer's axial reduction.
    for(const [u,v,z] of [[.1,.14,.05],[-.35,.12,-a*.48],[0,-.2,b*.37],[.03,.04,b]]) {
      const chi=x.flatMap(centre=>data.density.terms.map((terms,l)=>{
        const dz=z-centre, d2=u*u+v*v+dz*dz;
        return (l===2?dz:1)*terms.reduce((s,[alpha,c])=>s+c*Math.exp(-alpha*d2),0);
      }));
      const explicit=P.reduce((sum,p,j)=>sum+p*chi[Math.floor(j/9)]*chi[j%9],0);
      close(section.sample(z,Math.hypot(u,v)),explicit);
    }
    for(const [j,[z,r]] of [[0,0],[-a/2,0],[b/2,.4]].entries()) {
      let integral=0;
      for(let n=-120;n<120;n++) integral+=section.sample(z,Math.hypot(r,(n+.5)*.075))*.075;
      close(integral,projected.sample(z,r),5e-13);
      close(integral,values[j],.00012);
    }
  }
});

test('Both display resolutions sample unprojected density and invalidate their field cache on a rewind',()=>{
  for(const rate of [20,36]) {
    const table=fieldSampler(local,rate);
    for(const tick of [0,83,162,249,scene.end,83,0]) {
      const {x}=run({},tick).state;
      const grid=table(x), exact=local.section(x);
      assert.equal(table([...x]),grid);
      for(const centre of x) for(let i=-8;i<=8;i++) for(let j=0;j<12;j++) {
        const z=centre+.131*i, r=j*.103;
        close(interpolate(grid,z,r),exact.sample(z,r),rate===20?.00184:.00075);
      }
    }
  }
});

test('Spatial taps, orbit and shell level change the observation without perturbing the collision',()=>{
  assert.deepEqual(scene.cameraViews,['volume']);
  assert.equal(typeof scene.renderers.volume,'function');
  const t=run({},162), branch=t.fork(), {x}=t.state;
  const broadside=viewOf(x,{width:880,height:472,yaw:-.48,pitch:-.25});
  const section=local.section(x);
  const z=x[1], r=.37;
  const point=probeRay(section,broadside,(broadside.cx+z*broadside.k)/880,(broadside.cy-r*broadside.k)/472);
  branch.apply({id:'point',view:'volume',...point});
  close(branch.state.probe.z,z);
  close(branch.state.probe.r,r,1e-8);
  close(branch.read().localDensity,section.sample(z,r),1e-8);
  assert.equal(branch.read().density,null);
  assert.equal(branch.read().probeV,null);
  assert.match(scene.probe(branch.state,branch.params),/e\/a₀³/);
  const snapshot=new Trial(scene,JSON.parse(JSON.stringify(branch.snapshot())));
  assert.deepEqual(snapshot.read(),branch.read());

  const endOn=viewOf(x,{width:880,height:472,yaw:Math.PI/2-.48,pitch:-.25});
  const through=probeRay(section,endOn,.5,.5);
  const probe=t.fork();
  probe.apply({id:'point',view:'volume',...through});
  let maximum=0;
  for(let i=-3000;i<=3000;i++) {
    const coord=rayPoint(endOn,0,0,i*.001);
    maximum=Math.max(maximum,section.sample(coord.z,coord.r));
  }
  close(probe.read().localDensity,maximum,1e-6);
  assert.equal(probeRay(section,broadside,0,0),null);
  branch.apply({id:'param',key:'shell',value:.20});
  // At handover the denser level separates three lobes even while one
  // low-density isosurface covers all three nuclei.
  for(const centre of x) assert.ok(section.sample(centre,0)>.20);
  for(let k=0;k<2;k++) {
    const middle=section.sample((x[k]+x[k+1])/2,0);
    assert.ok(middle>t.params.shell && middle<branch.params.shell);
  }
  branch.seek(scene.end); t.seek(scene.end);
  branch.apply({id:'clear'});
  assert.deepEqual(branch.state,t.state);
});

test('Velocity Verlet reproduces direct UHF flight samples with matched clocks',()=>{
  for(const reference of data.checks.direct) {
    const p={...defaults(scene),incident:reference.incident};
    for(const dt of [reference.step_fs,.01]){
      const s=launch(surface,p);
      let matched=0;
      for(const [step,a,b,E] of reference.samples){
        const next=Math.round(step*reference.step_fs/dt);
        while(s.steps<next&&!s.exit) advance(surface,s,p,dt);
        // The faster-sampled detector can resolve an exit earlier.
        if(s.steps!==next) break;
        const [u,v]=separation(s);
        const bound=dt===reference.step_fs?2e-5:2.7e-5;
        close(u,a,bound);close(v,b,bound);
        close(kinetic(s)+s.f.V,E,dt===reference.step_fs?1e-5:.00016);
        const [x0,x1,x2]=s.x,[v0,v1,v2]=s.v;
        close(s.h*(x0+x1)+s.d*x2,0,1e-10);
        close(s.h*(v0+v1)+s.d*v2,0,1e-11);
        matched++;
      }
      assert.equal(matched,reference.samples.length-(dt===reference.step_fs?0:1));
      assert.equal(s.exit,reference.exit);
      close(s.time,reference.samples.at(-1)[0]*reference.step_fs,.04);
      assert.ok(s.drift<(dt===reference.step_fs?.00015:1e-5));
    }
  }
});

test('Energy allocation and isotope mass can change the channel at identical total energy',()=>{
  const a=run(phi(60)), b=run(phi(240)), c=run({incident:18.5}), d=run({incident:18.5,isotope:'H'});
  for(const [x,y] of [[a,b],[c,d]]){
    close(x.state.energy,y.state.energy,1e-10);
    assert.equal(x.read().exchange,1);assert.equal(y.read().exchange,0);
    assert.ok(y.read().margin>0);
  }
  assert.ok(c.state.d>d.state.d);
  assert.ok(Math.abs(c.state.initialV[2])<Math.abs(d.state.initialV[2]));
  const cold=run({incident:15},0).state.energy;
  for(let phase=0;phase<=360;phase+=15)close(run(phi(phase),0).state.energy-cold,4,1e-10);
  const worst=run({incident:26,isotope:'H',vibration:4,phase:210});
  assert.ok(worst.read().drift<.000265);
});

test('A passing geometry can recross. An unresolved detector stays unclassified at both step sizes',()=>{
  const arrival=run({},303);
  assert.equal(scene.stopWhen(arrival.state),false);
  arrival.advance();
  assert.equal(scene.stopWhen(arrival.state),true);
  const observed=arrival.read();
  arrival.seek(scene.end);
  assert.deepEqual(arrival.read(),observed);
  const first=run({incident:16.5,vibration:3,phase:345});
  assert.equal(first.read().exchange,0);
  assert.equal(first.read().passes,2);
  assert.equal(first.read().link,null);
  const p={incident:16,vibration:3,phase:0};
  const a=run(p), b=run({...p,fine:true});
  for(const t of [a,b]){
    assert.equal(t.read().time,72);
    assert.equal(t.state.exit,'timeout');
    assert.equal(t.read().exchange,null);
  }
  assert.equal(a.read().passes,4);assert.equal(b.read().passes,2);
  assert.ok(b.read().drift<a.read().drift);
  for(const initial of [{incident:12},{incident:23},phi(60),phi(240)]){
    const x=run(initial).read(), y=run({...initial,fine:true}).read();
    assert.equal(x.exchange,y.exchange);close(x.time,y.time,.01);
    assert.ok(y.drift < x.drift*.3);
  }
});

test('CLR is a living one-way observer. A control can erase its crossing without changing the forces',()=>{
  const a=run(),b=run({frozen:true}),c=run({response:2});
  for(const other of [b,c]){
    for(const key of ['x','v','f','energy','exit','crossings','time','drift'])assert.deepEqual(a.state[key],other.state[key]);
  }
  assert.ok(a.read().first<a.read().link);
  assert.ok(a.read().K2>2 && a.read().K1<1e-10);
  assert.equal(b.read().link,null);assert.equal(b.read().K2,0);
  assert.ok(c.read().K2<a.read().K2);
  assert.equal(scene.sound(a.state).length,0);
  const paused=run({},170), branch=paused.fork();
  const before=branch.state.K1;
  branch.apply({id:'param',key:'frozen',value:true});
  branch.seek(250);close(branch.state.K1,before);
  assert.equal(scene.sound(branch.state).length,2);
  branch.apply({id:'param',key:'frozen',value:false});
  branch.seek(scene.end);assert.ok(branch.state.K1<before);
  assert.deepEqual(branch.state.x,a.state.x);
});

test('Every preset, probe, export, replay and scoped equation works independently of the shell',()=>{
  assert.equal(scene.id,'collision');
  assert.match(scene.science.method,/PRELIMINARY \/ EXPLORATORY/);
  assert.match(scene.science.limits,/17\.88.*9\.61.*G07/);
  assert.match(scene.science.limits,/no force feedback/);
  for(const [i,eq] of scene.science.equations.entries()){
    const {tex,lexicon}=parseMath(scene.id,i,eq);
    const html=katex.renderToString(tex,mathOptions);
    for(const name of Object.keys(lexicon)) assert.ok(html.includes('data-symbol="'+name+'"'));
  }
  for(const preset of scene.presets) {
    const t=run(preset.params,168);
    for(const [view] of scene.views){
      t.apply({id:'point',view,x:.12,y:.25});
      const result=t.read();
      assert.deepEqual(Object.keys(result),Object.keys(scene.metrics));
      assert.ok(Object.values(result).every(v=>v===null||Number.isFinite(v)));
      assert.ok(scene.probe(t.state,t.params));
    }
    t.apply({id:'clear'});
    t.apply({id:'param',key:'response',value:3});
    t.seek(scene.end);
    const restored=new Trial(scene,JSON.parse(JSON.stringify(t.snapshot())),{bytes:0});
    assert.deepEqual(restored.state,t.state);
    assert.deepEqual(t.seek(15).seek(scene.end).state,restored.state);
    const {columns,rows}=scene.rows(t.state,t.params);
    assert.ok(rows.every(row=>row.length===columns.length));
    assert.equal(rows.at(-1).at(-1),t.state.exit);
    assert.equal(rows.at(-1)[0],t.read().time);
  }
});

test('Every Outcomes cell decodes to the original CSV at both time steps, including the missed verdict',async()=>{
  const dir=new URL('../public/data/genesis/',import.meta.url);
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  for(const name of ['launches.csv','launches.json']) {
    const digest=hash(await readFile(new URL(name,dir)));
    assert.equal(await readFile(new URL(name+'.sha256',dir),'utf8'),digest+'  '+name+'\n');
  }
  const raw=await readFile(new URL('launches.csv',dir),'utf8');
  assert.equal(hash(raw),'7b97042100e3c489b238c50329f79d7dea7970d6afd831f7e2992420378656ff');
  assert.equal(hash(raw),launches.provenance.sha256);
  assert.equal(hash(await readFile(new URL('collision.json',dir))),launches.provenance.inputSHA256);
  assert.equal(launches.provenance.evidence,'PRELIMINARY / EXPLORATORY');
  const channels=()=>({return:0,exchange:0,timeout:0,boundary:0});
  const summary={shots:0,nominal:channels(),fine:channels(),differentExits:0,differentCrossings:0,
    recrossedReturns:0,maxDrift:[0,0]};
  const distinct=new Set(), planes=new Map();
  for(const line of raw.trim().split('\n').slice(1)){
    const [e,atom,v,p,exit,time,drift,crossings,fineExit,ft,fd,fc]=line.split(',');
    const initial={incident:+e,isotope:atom,vibration:+v,phase:+p};
    const k=atom+'/'+v;
    if(!planes.has(k)) planes.set(k,lookup.plane(initial));
    const plane=planes.get(k);
    const i=(+e-6)*2, j=+p/15;
    assert.ok(0<=i && i<=40 && Number.isInteger(i));
    assert.ok(0<=j && j<=23 && Number.isInteger(j) && (+v!==0 || j===0));
    const shot={...initial,exit,time:+time,crossings:+crossings,fineExit,fineTime:+ft,fineCrossings:+fc};
    assert.deepEqual(plane.grid[j][i],shot);
    assert.deepEqual(lookup.pick(initial,plane.point(i,j)),shot);
    distinct.add([atom,v,p,e].join('/'));
    summary.shots++;
    summary.nominal[exit]++;
    summary.fine[fineExit]++;
    if(exit!==fineExit) summary.differentExits++;
    if(crossings!==fc) summary.differentCrossings++;
    if(+crossings>1 && exit==='return') summary.recrossedReturns++;
    summary.maxDrift[0]=Math.max(summary.maxDrift[0],+drift);
    summary.maxDrift[1]=Math.max(summary.maxDrift[1],+fd);
  }
  assert.equal(distinct.size,15826);
  assert.equal(planes.size,18);
  assert.equal(summary.shots,distinct.size);
  assert.deepEqual(summary,launches.summary);
  assert.deepEqual(summary.nominal,{return:8536,exchange:7289,timeout:1,boundary:0});
  assert.equal(summary.differentExits,0);
  assert.equal(summary.differentCrossings,1);
  assert.equal(summary.recrossedReturns,2);
  for(const atom of ['H','D']) {
    const initial={isotope:atom,vibration:0};
    const overview=lookup.plane(initial);
    assert.equal(overview.rows,9);
    // Nonzero rows here are 0° controls. No copies of zero-vibration
    // launches are substituted for the missing phases.
    for(let j=0;j<9;j++) for(let i=0;i<41;i++) {
      const reference=planes.get(atom+'/'+j*.5).grid[0][i];
      assert.deepEqual(overview.grid[j][i],reference);
      assert.deepEqual(lookup.pick(initial,overview.point(i,j)),reference);
    }
  }
});

test('Only the selected four settings reach a new shot. Archive taps leave the live trajectory intact',()=>{
  const view='outcomes';
  assert.equal(scene.prepareLabel,'Launch this shot');
  const current=run({vibration:3,incident:25,phase:30},95);
  const reference=current.fork();
  assert.equal(scene.preparation(current.state,current.params,view),null);
  const plane=lookup.plane(current.params);
  assert.deepEqual(plane.counts,{return:500,exchange:483,timeout:1,boundary:0});
  current.apply({id:'point',view,...plane.point(20,0)});
  const chosen=scene.preparation(current.state,current.params,view);
  assert.deepEqual(chosen,{incident:16,isotope:'D',vibration:3,phase:0});
  assert.equal(current.read().archiveExchange,null);
  assert.equal(current.read().archiveTime,72);
  assert.equal(current.read().time,reference.read().time);
  assert.match(scene.probe(current.state,current.params),/Unresolved.*4 distance crossings.*2 distance crossings/);
  assert.equal(scene.preparation(current.state,current.params,'chamber'),null);
  current.seek(scene.end);
  reference.seek(scene.end);
  assert.equal(current.read().exchange,1);
  assert.equal(current.read().archiveExchange,null);
  assert.equal(current.state.probe.exit,'timeout');
  assert.deepEqual({...current.state,probe:null},reference.state);
  const copy=new Trial(scene,JSON.parse(JSON.stringify(current.snapshot())),{bytes:0});
  assert.deepEqual(copy.state,current.state);
  assert.equal(copy.seek(94).read().archiveTime,null);
  copy.seek(95);
  assert.deepEqual(scene.preparation(copy.state,copy.params,view),chosen);
  copy.seek(scene.end).apply({id:'clear'});
  assert.equal(scene.preparation(copy.state,copy.params,view),null);
  assert.equal(copy.read().archiveTime,null);

  for(const settings of [chosen,phi(60),phi(240),{incident:16.5,vibration:3,phase:345},
    {incident:18.5,isotope:'H',vibration:0},{incident:23,vibration:0}]){
    const t=run(settings,0);
    const map=lookup.plane(t.params);
    const {i,j}=map.locate(t.params);
    t.apply({id:'point',view,...map.point(i,j)});
    const sample=t.state.probe;
    const params=scene.preparation(t.state,t.params,view);
    assert.deepEqual(Object.keys(params).sort(),['incident','isotope','phase','vibration']);
    for(const fine of [false,true]){
      const live=run({...params,fine});
      assert.deepEqual(live.tape.events,[]);
      assert.equal(live.state.probe,null);
      assert.equal(live.read().archiveTime,null);
      assert.equal(live.state.exit,fine?sample.fineExit:sample.exit);
      assert.equal(live.read().time,fine?sample.fineTime:sample.time);
      assert.equal(live.read().passes,fine?sample.fineCrossings:sample.crossings);
      assert.equal(live.read().exchange,t.read().archiveExchange);
    }
  }
});

test('Original and magnified taps name the same discrete sample at the edges and across portrait reflow',()=>{
  for(const p of [{isotope:'D',vibration:0},{isotope:'D',vibration:3},{isotope:'H',vibration:4}]) {
    const plane=lookup.plane(p);
    const tests=[[0,0],[0,plane.rows-1],[40,0],[40,plane.rows-1],[20,3]];
    for(const [i,j] of tests) {
      const shot=plane.grid[j][i];
      const focus=plane.locate(shot);
      assert.ok(focus.exact);
      for(const [width,height] of [[224,130],[375,510],[712,360],[1440,768]]) {
        const {main,detail}=outcomeLayout(plane,focus,{width,height});
        for(const box of detail?[main,detail]:[main]) {
          assert.deepEqual(box.hit(box.cx(i),box.cy(j)),[i,j]);
          for(let a=box.i0;a<box.i0+box.cols;a++) for(let b=box.j0;b<box.j0+box.rows;b++) {
            const hit=box.hit(box.cx(a),box.cy(b));
            assert.deepEqual(lookup.pick(p,plane.point(...hit)),plane.grid[b][a]);
          }
        }
      }
    }
  }
  const p={isotope:'D',vibration:3,phase:360,incident:16};
  const map=lookup.plane(p);
  assert.equal(map.locate(p).shot.phase,0);
  assert.ok(map.locate(p).exact);
  for(const offGrid of [{phase:5},{incident:15.8},{vibration:3.1}]) {
    const q={...p,...offGrid};
    assert.equal(lookup.plane(q).locate(q).exact,false);
  }
});
