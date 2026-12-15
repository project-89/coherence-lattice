import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import katex from 'katex';
import {Trial,defaults} from '../src/js/genesis/engine.js';
import {parseMath,mathOptions} from '../src/js/genesis/symbols.js';
import {readData} from '../src/js/genesis/matter/physics.js';
import {boys,integrals} from '../src/js/genesis/molecule/gaussian.js';
import {densityAt,distances,electronicSolver} from '../src/js/genesis/molecule/electronic.js';
import {DT,MIN_GAP,advance,angular,check,kinetic,launch,makeModel,potential} from '../src/js/genesis/molecule/motion.js';
import {geometry} from '../src/js/genesis/molecule/field.js';
import molecule from '../src/js/genesis/molecule/index.js';

const [scene]=molecule;
await scene.prepare();
const [input,reference,flight,bonds]=await Promise.all(['molecule','molecule-checks','molecule-flight','matter-bonds']
  .map(file=>readData('genesis/'+file)));
const model=makeModel(input), base=defaults(scene);
const dir=new URL('../public/data/genesis/',import.meta.url);
const near=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,a+' differs from '+b+' by more than '+tol);
const same=(a,b,tol=1e-12)=>{
  assert.equal(a.length,b.length);
  a.forEach((v,k)=>near(v,b[k],tol));
};
const run=(initial={},end=scene.end)=>new Trial(scene,{initial},{bytes:0}).seek(end);

test('The small runtime input and both independent checks match the pinned source and their sidecars',async()=>{
  for(const file of ['molecule.json','molecule-checks.json','molecule-flight.json']) {
    const hash=createHash('sha256').update(await readFile(new URL(file,dir))).digest('hex');
    assert.equal(await readFile(new URL(file+'.sha256',dir),'utf8'),hash+'  '+file+'\n');
  }
  assert.equal(input.provenance.revision,bonds.provenance.revision);
  assert.equal(input.provenance.runRevision,bonds.provenance.runRevision);
  for(const key of ['receiptSHA256','driverSHA256','basisSHA256'])
    assert.ok(Object.values(bonds.provenance.sha256).includes(input.provenance[key]));
  assert.deepEqual(input.terms,bonds.bases['STO-3G'].H2_orbitals[0][4]);
  assert.equal(input.provenance.evidence,'PRELIMINARY / EXPLORATORY');
  assert.deepEqual(Object.keys(input),['provenance','basis','terms','masses','kcalPerHartree','acceleration','units']);
});

test('Both Boys values agree with direct quadrature from zero through the large-argument tail',()=>{
  const n=4096,out=new Float64Array(2);
  for(const x of [0,1e-10,.124,.249,.25,.501,.75,1,4.8,12,25,37.75,37.999,38,130,600]) {
    let a=0,b=0;
    for(let j=0;j<=n;j++){
      const u=(j/n)**2;
      const f=Math.exp(-x*u)*(j===0||j===n?1:j%2?4:2);
      a+=f;b+=u*f;
    }
    boys(x,out);
    near(out[0],a/(3*n),1.6e-14);
    near(out[1],b/(3*n),1.6e-14);
  }
});

test('All Gaussian slots differentiate consistently with the three squared distances',()=>{
  const ints=integrals(input.terms,3);
  for(const row of reference.rows.slice(2,7)){
    const q=distances(row.x);
    const data=ints.evaluate(q).slice();
    for(let k=0;k<3;k++){
      const eps=.0004;
      const at=d=>ints.evaluate(q.map((v,j)=>j===k?v+eps*d:v)).slice();
      const [u,v,w,z]=[-2,-1,1,2].map(at);
      for(let n=4;n<data.length;n+=4) near(data[n+k+1],(u[n]-8*v[n]+8*w[n]-z[n])/(12*eps),1.4e-10);
    }
  }
});

test('The same contractions recover all 36 LP-096 H₂ singlet and triplet data points',()=>{
  const pair=electronicSolver(input.terms,2);
  for(const spin of [false,true]){
    const archive=bonds.bases['STO-3G'][spin?'triplet':'singlet'];
    assert.equal(archive.length,18);
    for(const {R,E,delta,s,P,c} of archive) {
      const f=pair([0,0,R,0],spin);
      near(f.E,E,1.5e-14);
      near(f.E-2*model.atom,delta,1.6e-14);
      near(f.S[1],s,1.5e-15);
      same(f.P,[P[0],P[1],P[1],P[2]],5.1e-13);
      near(f.alignment[0],c,4e-15);
      near(f.spin,spin?2:0,1e-12);
      near(f.count,2);
    }
  }
});

test('Independent C99 integrals, Fock-space diagonalization and five-point forces match the three-centre solver',()=>{
  assert.equal(reference.rows.length,28);
  let ties=0;
  for(const {x,energies,P,force,refined} of reference.rows) {
    const f=model.solve(x);
    assert.equal(f.levels.length,9);
    same(f.levels.map(v=>v+f.nuclear),energies,2.6e-13);
    assert.ok(f.residual<5e-14);
    near(f.count,3,3e-14);
    if(!P) {
      ties++;
      assert.ok(f.gap<1e-12);
      assert.equal(check(model,x).reason,'gap');
      continue;
    }
    same(f.P,P,2e-14);
    same(f.force,force,2.1e-11);
    same(f.force,refined,3e-11);
    near(f.spin,.75,1e-13);
    for(const c of f.alignment) assert.ok(c>=0 && c<=1);
    near(f.force[0]+f.force[2]+f.force[4],0,2e-15);
    near(f.force[1]+f.force[3]+f.force[5],0,2e-15);
    let torque=0;
    for(let j=0;j<3;j++) torque+=x[2*j]*f.force[2*j+1]-x[2*j+1]*f.force[2*j];
    near(torque,0,3e-15);
  }
  assert.equal(ties,1);
});

test('Rigid motion and relabelling preserve the energy and rotate the three forces and density',()=>{
  const x=[-1.55,.18,-.21,-.48,1.14,.82], f=model.solve(x);
  const b=[.62,-.71,.33];
  const rho=densityAt(model.terms,x,f.P,...b);
  const rotate=(u,v)=>[.8*u-.6*v,.6*u+.8*v];
  const shift=(u,v)=>rotate(u,v).map((r,i)=>r+(i?1.35:-.41));
  for(const order of [[2,1,0],[1,0,2],[1,2,0]]){
    const q=order.flatMap(j=>shift(x[2*j],x[2*j+1])), g=model.solve(q);
    near(g.E,f.E,6e-15);
    same(g.force,order.flatMap(j=>rotate(f.force[2*j],f.force[2*j+1])),1e-14);
    same(g.P,order.flatMap(i=>order.map(j=>f.P[3*i+j])),2e-14);
    near(densityAt(model.terms,q,g.P,...shift(...b),b[2]),rho,2e-15);
  }
});

test('The symmetric collinear stationary point is unstable to exchange and stable to bending and stretch',()=>{
  const solve=(r,x=0,y=0)=>model.solve([-r,0,x,y,r,0]);
  let lo=1.5,hi=2.2;
  for(let i=0;i<50;i++){
    const r=(lo+hi)/2;
    if(solve(r).force[0]<0)lo=r;
    else hi=r;
  }
  const r=(lo+hi)/2,f=solve(r);
  near(r,1.770287332113,1e-11);
  near((f.E-model.zero)*model.kcal,20.5701364966,1e-9);
  near(Math.max(...f.force.map(Math.abs)),0,1e-14);
  for(const d of [-.001,.001]) {
    assert.ok(solve(r,d).E<f.E);
    assert.ok(solve(r,0,d).E>f.E && solve(r+d).E>f.E);
  }
});

test('The two complete independent flights detect identical partners at identical integration steps',()=>{
  near(flight.bond,model.bond,5e-15);
  near(flight.zero,model.zero,5e-15);
  assert.equal(flight.dt_fs,DT);
  assert.equal(flight.shots.length,2);
  for(const {offset,pair,samples} of flight.shots) {
    const p={...base,impact:offset}, s=launch(model,p);
    for(const sample of samples) {
      while(!s.exit&&s.steps<sample.k)advance(model,s,p,DT);
      assert.equal(s.steps,sample.k);
      same(s.x,sample.x,5e-10);
      same(s.v,sample.v,2e-10);
      near(potential(s),sample.V,2e-8);
      near(kinetic(s),sample.T,2e-8);
    }
    assert.equal(['AB','AC','BC'][s.partner],pair);
    assert.ok(s.binding>0);
    assert.equal(s.steps,offset===.8?1103:1507);
    assert.equal(s.solves,s.steps+1);
  }
});

test('Jacobi preparation conserves the vibration budget across phases and starts with zero net momentum',()=>{
  for(const isotope of ['H','D'])for(const impact of [-3,.8,3]) {
    const p={...base,isotope,impact,orientation:35};
    const unexcited=launch(model,p);
    near(kinetic(unexcited),p.incident,1e-12);
    for(const phase of [0,45,90,173,180,270,315,360]) {
      const s=launch(model,{...p,vibration:24,phase});
      near(s.total,unexcited.total+24,8e-10);
      near(kinetic(s),p.incident+24*Math.cos(phase*Math.PI/180)**2,3e-12);
      for(const u of [0,1]) {
        for(const vector of [s.x,s.v])
          near(s.mass.reduce((sum,m,i)=>sum+m*vector[2*i+u],0),0,3e-15);
      }
      near(s.L,impact*(s.mass[0]*2*(s.v[0]+s.v[2])/2),2e-15);
    }
  }
});

test('All named examples and contrasting launches retain their channels under step halving',()=>{
  const expected=['BC','AB','BC','BC','AC','gap','BC','AB','AB'];
  const settings=[...scene.presets.map(x=>x.params),{...scene.presets[2].params,orientation:-20},
    {...scene.presets[3].params,isotope:'H'}];
  assert.equal(settings.length,expected.length);
  for(const [i,config] of settings.entries()) {
    const a=run(config), b=run({...config,fine:true});
    for(const t of [a,b]) {
      const s=t.state;
      assert.ok(scene.stopWhen(s));
      assert.equal(s.partner===null?s.exit:['AB','AC','BC'][s.partner],expected[i]);
      assert.ok(s.drift<.006 && s.angularDrift<1e-12);
      near(s.f.count,3);
      if(s.exit==='gap'){
        assert.equal(t.read().exchange,null);
        assert.ok(s.f.gap>=MIN_GAP && s.tried.gap<MIN_GAP);
        assert.ok(s.time<s.tried.time && s.minGap===s.tried.gap);
        assert.ok(t.read().minGap<10);
      } else {
        assert.equal(t.read().exchange,s.partner===0?0:1);
        near(t.read().minGap,1000*s.minGap);
      }
      const {columns,rows}=scene.rows(s);
      assert.ok(rows.every(r=>r.length===columns.length));
      assert.equal(rows.at(-1)[0],s.time);
      assert.equal(rows.at(-1).at(-2),s.exit);
      assert.deepEqual(scene.sound(s),[]);
    }
    near(a.state.time,b.state.time,.031);
    assert.ok(b.state.drift<.28*a.state.drift);
    if(a.state.angle!=null)near(a.state.angle,b.state.angle,.003);
  }
});

test('Mirror shots reverse the transverse motion and static observers cannot change the flight',()=>{
  const a=run(),b=run({impact:-base.impact}),fixed=run({frozen:true}),slow=run({response:2});
  for(let k=0;k<a.state.history.length;k++) {
    const r=a.state.history[k], other=b.state.history[k];
    same(r.x,other.x.map((v,i)=>i%2?-v:v),1e-12);
    near(r.V,other.V);
    near(r.T,other.T);
  }
  near(a.state.angle,-b.state.angle);
  near(angular(a.state),-angular(b.state));
  for(const control of [fixed,slow]) {
    for(const key of ['x','v','f','drift','steps','exit','angle','binding'])
      assert.deepEqual(control.state[key],a.state[key]);
  }
  assert.deepEqual(fixed.state.K,fixed.state.history[0].K);
  assert.ok(a.state.K[2]>1 && a.state.K[0]<1e-10 && fixed.state.K[2]===0);
  assert.notDeepEqual(slow.state.K,a.state.K);
});

test('Domain stops and time reversal act on valid nuclear states without feedback from K',()=>{
  assert.equal(check(model,[0,0,.7,0,1.85,0]).reason,'close');
  assert.equal(check(model,[0,0,1.35,0,14,0]).reason,'range');
  assert.equal(check(model,[0,0,2,0,1,Math.sqrt(3)]).reason,'gap');
  const s=launch(model,base);
  for(let j=0;j<600;j++)advance(model,s,base,DT);
  const t=s.time;
  s.v=s.v.map(v=>-v);
  for(let j=0;j<599;j++)advance(model,s,base,DT);
  const previous=launch(model,base);
  advance(model,previous,base,DT);
  assert.ok(t<s.time);
  same(s.x,previous.x,5e-11);
  same(s.v,previous.v.map(v=>-v),5e-11);
  assert.notDeepEqual(s.K,previous.K);
});

test('A plane probe, spectrum, history and a mid-flight freeze all replay at the exact ticks',()=>{
  const t=new Trial(scene).seek(145);
  for(const [view] of scene.views) {
    let pt={x:.75,y:.8};
    if(view==='flight'||view==='density') {
      const info={view,width:380,height:510,zoom:1.2,yaw:.21,pitch:.31};
      const g=geometry(t.state.x,info), {x}=t.state;
      const [u,v]=g.project(x[2],x[3]);
      pt=g.pick(u/info.width,v/info.height);
    }
    t.apply({id:'point',view,...pt});
    const m=t.read();
    assert.deepEqual(Object.keys(m),Object.keys(scene.metrics));
    if(view==='flight'||view==='density') {
      assert.ok(m.density>.15 && m.change<0);
      near(t.state.probe.x,t.state.x[2]);
      near(t.state.probe.y,t.state.x[3]);
    }
    if(view==='states')assert.equal(m.coefficient,t.state.f.P[6]);
    if(view==='energy'||view==='links')assert.ok(m.sampleTime<t.state.time);
    assert.ok(scene.probe(t.state,t.params).length>20);
  }
  t.apply({id:'point',view:'states',x:.125,y:0});
  assert.equal(t.read().selectedRoot,t.read().gap);
  const before=[...t.state.K];
  t.apply({id:'param',key:'frozen',value:true});
  t.seek(178);
  assert.deepEqual(t.state.K,before);
  t.apply({id:'clear'});t.apply({id:'param',key:'frozen',value:false});
  t.seek(250);
  assert.equal(t.state.probe,null);
  assert.equal(scene.sound(t.state).length,3);
  const restored=new Trial(scene,JSON.parse(JSON.stringify(t.snapshot())),{bytes:0});
  assert.deepEqual(restored.state,t.state);
  t.seek(23).seek(250);
  assert.deepEqual(restored.state,t.state);
});

test('Scoped equations render and proof links correspond to the local theorem declarations',async()=>{
  for(const [i,eq] of scene.science.equations.entries()){
    const {tex,lexicon}=parseMath(scene.id,i,eq);
    const html=katex.renderToString(tex,mathOptions);
    for(const name of Object.keys(lexicon))assert.ok(html.includes('data-symbol="'+name+'"'));
  }
  assert.match(scene.science.method,/PRELIMINARY \/ EXPLORATORY/);
  assert.match(scene.science.limits,/20\.57.*9\.61.*G07/);
  const lean=await readFile(new URL('Molecule.lean',dir),'utf8');
  for(const proof of scene.science.proofs) {
    assert.equal(proof.repo,'genesis');
    assert.equal(proof.file,'Molecule.lean');
    assert.ok(proof.decl.startsWith('Genesis.Molecule.'));
    assert.ok(lean.includes('theorem '+proof.decl.split('.').at(-1)+' '));
  }
});
