import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import katex from 'katex';
import {Trial} from '../src/js/genesis/engine.js';
import {parseMath, mathOptions} from '../src/js/genesis/symbols.js';
import lab from '../src/js/genesis/matter/index.js';
import {BOHR_ANGSTROM, besselRatio, densityFunction, directionalGap, formFactor, readData, response} from '../src/js/genesis/matter/physics.js';
import {cases} from '../src/js/genesis/matter/chemistry.js';
import {logPosition, physicalRadius, radialSamples} from '../src/js/genesis/matter/atomic-art.js';
import {bondField, intersection, sampleField} from '../src/js/genesis/matter/bond-cloud.js';
import {debye, kAt} from '../src/js/genesis/matter/scattering.js';
import {orders} from '../src/js/genesis/matter/spectrum.js';
import {direction} from '../src/js/genesis/matter/nuclear-art.js';
import {shell} from '../src/js/physics/nuclei-model.js';

const [nuclei, atoms, bonding, reactions, torsion] = lab;
await Promise.all(lab.map(m=>m.prepare()));
const [bonds, reaction, geometry, twist, scatter] = await Promise.all(
  ['bonds','reactions','geometry','torsion','scattering'].map(name=>readData('genesis/matter-'+name)));
const close = (x,y,eps=1e-12) => assert.ok(Math.abs(x-y)<=eps, x+' differs from '+y);
const distance = (xyz,i,j) => Math.hypot(...xyz[i].map((x,k)=>x-xyz[j][k]));
const param = (t,key,value) => t.apply({id:'param',key,value});
const point = (t,view,x=.25,y=.35) => t.apply({id:'point',view,x,y});
function finite(value) {
  if (typeof value==='number') assert.ok(Number.isFinite(value));
  else if (value && typeof value==='object') Object.values(value).forEach(finite);
}

test('All five guides expose scoped terms, primary data and bounded claims', async () => {
  assert.deepEqual(lab.map(m=>m.id),['nuclei','atoms','bonding','reactions','torsion']);
  for (const m of lab) {
    const a=m.science;
    assert.match(a.method,/PRELIMINARY \/ EXPLORATORY/);
    assert.ok(m.steps.length>=3 && a.limits && a.challenge);
    for (const [j,eq] of a.equations.entries()) {
      const {tex,lexicon}=parseMath(m.id,j,eq);
      const html=katex.renderToString(tex,mathOptions);
      assert.equal(Object.keys(lexicon).length,Object.keys(eq.terms).length);
      for (const name of Object.keys(lexicon)) assert.ok(html.includes('data-symbol="'+name+'"'));
    }
    for (const proof of a.proofs) {
      assert.match(proof.rev,/^[a-f0-9]{40}$/);
      assert.match(proof.file,/^Foundation\/Rung2_Matter_3D\/.+\.lean$/);
      assert.ok(proof.note && proof.decl.startsWith('Foundation.Rung2.'));
    }
    for (const {url} of a.sources) {
      assert.match(url,/^\/data\//);
      await readFile(new URL('../public'+url, import.meta.url));
    }
  }
});

test('Preset playback, interventions, forks and exports survive a JSON round trip', () => {
  for (const m of lab) {
    for (const preset of m.presets) {
      const t=new Trial(m,{initial:preset.params,events:preset.events||[]});
      const end=m.end??253;
      t.seek(end);
      const saved=structuredClone(t.state), readings=t.read();
      finite(saved);
      assert.deepEqual(Object.keys(readings),Object.keys(m.metrics));
      const {rows,columns}=m.rows(t.state,t.params);
      assert.ok(rows.length && rows.every(row=>row.length===columns.length));
      finite(rows);
      assert.ok(m.probe(t.state,t.params).length>0);
      assert.deepEqual(t.state,saved);
      t.seek(0).seek(end);
      assert.deepEqual(t.state,saved);
      t.seek(Math.floor(end/2));
      const fork=t.fork();
      for (const [view] of m.views) point(fork,view);
      for (const {id} of m.actions||[]) fork.apply({id});
      for (const ctrl of m.controls) {
        if (ctrl.restart) continue;
        const value=ctrl.options?.at(-1)[0]??ctrl.max??!ctrl.value;
        param(fork,ctrl.id,value);
      }
      fork.seek(end);
      const restored=new Trial(m,JSON.parse(JSON.stringify(fork.snapshot())),{bytes:0});
      finite(restored.state);
      assert.deepEqual(restored.state,fork.state);
      assert.deepEqual(restored.read(),fork.read());
      assert.deepEqual(t.seek(end).read(),readings);
    }
  }
});

test('Offline extracts retain the clean R1 source, the failed helium gate and the sidecar digest', async () => {
  for (const data of [bonds,reaction,geometry,twist,scatter]) {
    const {revision,runRevision,gates,sha256,evidence}=data.provenance;
    assert.equal(revision,'8991bf39354599224e3a1d93f606bccffdbddafa');
    assert.equal(runRevision,'1d9a7e934b4c998e0eb4cafa3f4f8e416b0c2757');
    assert.equal(sha256['experiments/lattice_physics/results/exp_lp096_results.json'],
      '35645e05d0749a069f1d382b15b3fac94b2434c652c8a5844f77e8c215f1fb6d');
    assert.equal(evidence,'PRELIMINARY / EXPLORATORY');
    assert.equal(Object.values(gates).length,12);
    assert.deepEqual(Object.keys(gates).filter(k=>!gates[k]),['G07_T1A_all_R_singlet_bridge_vs_triplet_He2_Pauli']);
  }
  for (const name of ['bonds','reactions','geometry','torsion','scattering']) {
    const file='matter-'+name+'.json';
    const path=new URL('../public/data/genesis/'+file,import.meta.url);
    const digest=createHash('sha256').update(await readFile(path)).digest('hex');
    assert.equal(await readFile(new URL(file+'.sha256',path),'utf8'),digest+'  '+file+'\n');
  }
});

test('Winding integrates correctly and the binding shift depends on the boundary and the grid', () => {
  for (const [charge,b,crest,sign] of [['2',2,4,1],['3',3,9,-1],['4',4,8,1],['fine',4,8,-1]]) {
    const t=new Trial(nuclei,{initial:{charge}});
    close(t.read().mean,b,2e-8);
    t.apply({id:'crest'});
    close(t.read().local,crest);
    t.apply({id:'node'});
    close(t.read().local,0);
    assert.ok(t.read().shift<0);
    param(t,'boundary','Dirichlet');
    const x=t.read();
    assert.equal(Math.sign(x.shift),sign);
    close(x.saved,100*(1-x.whole/x.reference));
    close(x.shift,x.saved-x.control);
    assert.equal(x.staticShape,x.shape);
  }
});

test('All 12 angular strengths agree with LP-094, and a probe equals a direct Legendre projection', () => {
  const u=.31,v=.22,[a,b,c]=direction(u,v);
  const legendre=(l,x)=>{
    switch(l) {
      case 2:return (3*x*x-1)/2;
      case 3:return (5*x**3-3*x)/2;
      case 4:return (35*x**4-30*x*x+3)/8;
      case 6:return (231*x**6-315*x**4+105*x*x-5)/16;
    }
  };
  for(const B of [2,3,4]) {
    const t=new Trial(nuclei,{initial:{charge:String(B)}});
    const points=shell(B,16384);
    const total=points.reduce((sum,row)=>sum+row.j,0);
    assert.equal(t.read().order,B);
    point(t,'spectrum',u,v*.5);
    for(const [i,l] of orders.entries()) {
      point(t,'spectrum',(i+.5)/orders.length,.875);
      const r=t.read();
      assert.equal(r.order,l);
      close(r.magnitude,r.archived,8e-7);
      let direct=0;
      for(const {x,y,z,j} of points) direct+=j*legendre(l,a*x+b*y+c*z);
      close(r.component,(2*l+1)*direct/total);
    }
    t.apply({id:'order'});
    assert.equal(t.read().order,2);
  }
});

test('Restarting different windings preserves every angular coefficient and strength', () => {
  const baseline=new Map();
  for(let j=0;j<4;j++) for(const charge of ['2','3','4']) {
    const t=new Trial(nuclei,{initial:{charge}});
    if(baseline.has(charge)) assert.deepEqual(t.state,baseline.get(charge));
    else baseline.set(charge,structuredClone(t.state));
    for(let i=0;i<orders.length;i++) {
      const r=t.read();
      close(r.magnitude,r.archived,8e-7);
      t.apply({id:'order'});
    }
  }
});

test('Every archived neutral profile returns its electron count at zero momentum', async () => {
  const {profiles}=await readData('physics/periodic-table-density');
  const {elements}=await readData('physics/periodic-table-results');
  assert.equal(profiles.length,20);
  assert.equal(elements.length,118);
  assert.equal(elements.filter(a=>!a.converged).length,7);
  assert.equal(elements.filter(a=>a.nist==null).length,10);
  assert.equal(elements.filter(a=>a.kind==='direct').length,98);
  for (const p of profiles) {
    const element=atoms.controls[0].options.find(([k])=>parseInt(k,10)===p.z)[0];
    const t=new Trial(atoms,{initial:{element,k:0}});
    assert.equal(p.radius.length,84);
    for (const r of p.radius) close(physicalRadius(p,logPosition(p,r)),r);
    for (const f of p.frames) {
      close(formFactor(p,f,0),p.z,4e-11);
      close(t.read().count,t.read().amplitude);
      assert.equal(t.read().iteration,f.step);
      close(Math.max(...radialSamples(p,f)),1);
      t.apply({id:'next'});
    }
    point(t,'series',1);
    assert.equal(t.read().nist,null);
    assert.equal(t.read().difference,null);
    point(t,'series',62/117);
    assert.equal(t.read().converged,0);
    point(t,'scatter',.5);
    close(t.read().momentum,3);
    close(t.read().amplitude,formFactor(p,p.frames.at(-1),3*BOHR_ANGSTROM));
    param(t,'k',2);
    close(t.read().momentum,2);
    point(t,'profile',1);
    assert.ok(t.read().radial!=null);
  }
});

test('The three reciprocal arms use the stated variational energy and stay separate from one-way CLR', () => {
  const base=bonds.reciprocal[0];
  assert.deepEqual(bonds.reciprocal.map(a=>a.Lambda_Ha),[0,.01,.05]);
  for (const a of bonds.reciprocal) {
    assert.equal(a.curve.length,11);
    for (const {I_tot,E_bo,E_clr,K_star:k,c_AB:c} of a.curve) {
      let i0=1,term=1;
      for (let j=1;j<=24;j++) i0+=term*=k*k/(4*j*j);
      close(E_clr,a.Lambda_Ha*(k*k/6-c*Math.log(i0)));
      close(I_tot,E_bo+E_clr);
      close(c*besselRatio(k)-k/3,0);
    }
    if (a===base) continue;
    const t=new Trial(bonding,{initial:{species:'helium',feedback:String(a.Lambda_Ha)}});
    assert.ok(a.R_eq_bohr<base.R_eq_bohr && a.D_e_Ha>base.D_e_Ha);
    close(t.read().eq,a.R_eq_bohr);
    const saved=t.read().R;
    for (const [i,q] of a.curve.entries()) {
      point(t,'feedback',i/(a.curve.length-1));
      close(t.read().probeR,q.R);
      close(t.read().shift,1e3*(q.I_tot-base.curve[i].I_tot));
      close(t.read().R,saved);
    }
  }
});

// Cylindrical volume element. The half-plane is reflected across the midpoint.
// Simpson's rule here is independent of the renderer and the original SCF code.
function integrate(rho) {
  const n=200,h=.05;
  const weight=i=>i===0||i===n?1:i%2?4:2;
  let sum=0;
  for (let i=1;i<=n;i++) for (let j=0;j<=n;j++) sum+=weight(i)*weight(j)*i*h*rho(i*h,j*h);
  return 4*Math.PI*h*h*sum/9;
}

test('All 162 diatomic link histories reproduce K(40) and the nine reference sections integrate to 2 or 4 electrons', () => {
  let count=0;
  for (const [basis,record] of Object.entries(bonds.bases)) {
    for (const species of ['singlet','triplet','helium']) {
      for (const a of record[species]) {
        const t=new Trial(bonding,{initial:{basis,species,start:String(a.R)}});
        const population=species==='helium'?4:2;
        close(a.c,2*a.s/(1+a.s*a.s)*Math.max(0,a.ng-a.nu)/population);
        close(t.seek(200).read().difference,0);
        close(t.read().coupling,a.K40);
        if (a.R===1.4) {
          const helium=species==='helium';
          const rho=densityFunction(record[helium?'He2_orbitals':'H2_orbitals'],a);
          const ref=densityFunction(record[helium?'He2_orbitals':'H2_orbitals'],
            {R:a.R,P:record[helium?'He2_isolated':'H2_isolated']});
          close(rho(.1,.6),rho(.1,-.6),2e-9);
          close(integrate(rho),helium?4:2,8e-5);
          close(integrate(ref),population,8e-5);
          close(rho(0,0)-ref(0,0),t.read().gainMid);
          close(rho(0,0),t.read().mid);
        }
        count++;
      }
    }
  }
  assert.equal(count,162);
  const t=new Trial(bonding).seek(75), k=t.read().coupling;
  param(t,'frozen',true);
  t.apply({id:'stretch'});
  close(t.seek(155).read().coupling,k);
  param(t,'frozen',false);
  assert.ok(t.seek(200).read().coupling<k);
  assert.equal(t.read().difference,null);
  close(bonds.bases['6-31G(d,p)'].helium.at(-1).delta,bonds.pauli.He2_min_dE_vs_2He_Ha);
  assert.ok(bonds.pauli.He2_min_dE_vs_2He_Ha<0 && bonds.bases['STO-3G'].helium.at(-1).delta>0);
  assert.ok(bonds.pauli.He2_max_c_all_R_all_bases<2/3 && bonds.pauli.H2_triplet_max_c_all_R_all_bases<2/3);
});

test('The orbital surface agrees with its analytic sections and refines a ray against the orbitals', () => {
  const basis=bonds.bases['6-31G(d,p)'];
  for (const species of ['singlet','triplet','helium']) {
    const tag=species==='helium'?'He2':'H2';
    const row=basis[species].find(a=>a.R===2);
    const rho=densityFunction(basis[tag+'_orbitals'],row);
    const ref=densityFunction(basis[tag+'_orbitals'],{R:2,P:basis[tag+'_isolated']});
    const field=bondField(2,rho,ref);
    for (const x of [0,.25,.5,.75,1,1.25]) {
      close(sampleField(field,1,x),rho(x,1),2e-7);
      close(sampleField(field,-1,x,1),rho(x,1)-ref(x,1),2e-7);
    }
    const hit=intersection(field,[1,0,0],.1,0,0,rho);
    if (species==='triplet') assert.equal(hit,null);
    else close(rho(hit.r,hit.z),.1,1e-8);
    const slanted=intersection(field,[.8,0,.6],.045,.8,0,rho);
    close(rho(slanted.r,slanted.z),.045,1e-8);
  }
});

test('Both living links and their derived flux match all 148 saved images', () => {
  let count=0;
  for (const [path,record] of Object.entries(reaction.paths)) {
    const {images,ts_localization:loc}=record;
    const t=new Trial(reactions,{initial:{path}});
    const live=t.state.links, frozen=response(images,'frozen',500), instant=response(images,'instant',500);
    const reverse=response(images,'reverse',500);
    finite([live,frozen,instant,reverse]);
    close(live.gain[0],instant.gain[0]);
    close(reverse.gain.at(-1),instant.gain.at(-1));
    assert.equal(images[live.peak].s_mw,loc.s_peak_primary_living);
    assert.equal(t.read().archiveCross,loc.s_cross_living);
    if (loc.s_cross_living==null) assert.equal(t.read().crossing,null);
    else close(t.read().crossing,loc.s_cross_living);
    close(t.read().area,loc.living_hysteresis_area_BO);
    close(directionalGap(images,response(images,'live',20),reverse).area,loc.living_hysteresis_area_slow);
    if (loc.s_cross_inst==null) assert.equal(instant.crossing,null);
    else close(instant.crossing,loc.s_cross_inst);
    assert.ok(loc.shuffled_null_mean_abs_s>0 && loc.smooth_block_null_mean_abs_s>0);
    for (const [i,img] of images.entries()) {
      for (const {s1,b1,c_AB} of [img.break,img.form]) close(c_AB,2*s1*b1/(1+s1*s1));
      close(live.loss[i],img.K_break_living);
      close(live.gain[i],img.K_form_living);
      close(live.flux[i],img.phi_rewiring_living);
      close(frozen.flux[i],0);
      close(frozen.flux[i],img.phi_rewiring_frozen);
      close(instant.loss[i],img.break.K_star);
      close(instant.gain[i],img.form.K_star);
      assert.equal(img.W6!=null,path==='R4');
      count++;
    }
    t.apply({id:'saddle'});
    close(t.read().at,0);
    close(t.read().energy,0);
    t.apply({id:'peak'});
    assert.equal(t.read().at,loc.s_peak_primary_living);
    param(t,'mode','frozen');
    assert.equal(t.read().peak,path==='R4'?loc.s_peak_primary_living:null);
    assert.equal(t.read().flux,0);
    assert.equal(t.read().crossing,null);
    assert.equal(t.read().area,0);
    param(t,'mode','live');
    param(t,'horizon',20);
    assert.notDeepEqual(t.state.links,live);
  }
  assert.equal(count,148);
});

test('Reconstructed permutation histograms recover the archived null means at the original path coordinates', () => {
  for (const {images,null_peak_counts:counts,ts_localization:loc} of Object.values(reaction.paths)) {
    for (const [name,histogram] of Object.entries(counts)) {
      assert.equal(histogram.length,images.length);
      const n=histogram.reduce((sum,a)=>sum+a,0);
      assert.equal(n,name==='shuffled'?200:images.length-1+40);
      const mean=histogram.reduce((sum,count,i)=>sum+count*Math.abs(images[i].s_mw),0)/n;
      close(mean,loc[name+'_null_mean_abs_s']);
    }
  }
});

test('Pitch follows the declared couplings, even in a frozen control', () => {
  for (const m of [bonding,reactions]) {
    const t=new Trial(m);
    const tones=()=>m.sound(t.state,t.params);
    for (const i of [0,Math.floor(t.end/2),t.end]) {
      const r=t.seek(i).read(), [a,b]=tones();
      close(a.hz,196*2**((m===bonding?r.coupling:r.bond1)/2));
      close(b.hz,196*2**((m===bonding?r.steady:r.bond2)/2));
      assert.ok(a.pan<0 && b.pan>0 && a.level>0 && b.level>0);
    }
  }
  const t=new Trial(reactions,{initial:{mode:'frozen'}});
  const start=reactions.sound(t.state,t.params);
  t.seek(t.end);
  assert.deepEqual(reactions.sound(t.state,t.params),start);
});

test('All 148 replayed geometries preserve the original atom order, endpoints and tracked distances', () => {
  assert.deepEqual(Object.keys(geometry.paths),Object.keys(cases));
  let count=0;
  for (const [path,record] of Object.entries(reaction.paths)) {
    const {n_images:n,images}=record, {pairs,atoms}=cases[path];
    const t=new Trial(reactions,{initial:{path}});
    const replay=geometry.paths[path];
    count+=replay.xyz.length;
    assert.equal(replay.maxDifference,0);
    assert.equal(replay.xyz.length,n);
    assert.deepEqual(replay.xyz[0],record.xyz_end_reactant);
    assert.deepEqual(replay.xyz.at(-1),record.xyz_end_product);
    const [a,b]=pairs[0];
    point(t,'structure',(a+.5)/atoms.length);
    point(t,'structure',(b+.5)/atoms.length);
    for (const [i,xyz] of replay.xyz.entries()) {
      assert.equal(xyz.length,atoms.length);
      close(distance(xyz,...pairs[0]),images[i].r_break);
      close(distance(xyz,...pairs[1]),images[i].r_form);
      point(t,'links',i/(n-1));
      close(t.read().distance,images[i].r_break);
      assert.ok(t.read().debye>0);
    }
  }
  assert.equal(count,148);
});

test('Uninterrupted playback visits every archived geometry in order, including the saddle and both ends', () => {
  for (const [path,record] of Object.entries(reaction.paths)) {
    const t=new Trial(reactions,{initial:{path}});
    const seen=[];
    for(let tick=0;tick<=t.end;tick++) {
      const {at,energy,distance}=t.seek(tick).read();
      if(at!==seen.at(-1)) seen.push(at);
      if(at===0) close(energy,0);
      assert.equal(distance,null);
    }
    assert.deepEqual(seen,record.images.map(q=>q.s_mw));
    t.seek(0);
    assert.equal(t.read().at,seen[0]);
  }
});

test('All six paths resume after jumps while live, frozen and reverse controls retain the same geometries', () => {
  for(const [path,record] of Object.entries(reaction.paths)) {
    const t=new Trial(reactions,{initial:{path}});
    t.apply({id:'saddle'});
    t.seek(16);
    assert.ok(t.read().at>0 && t.read().at<record.images.at(-1).s_mw);
    const live=t.read();
    for(const mode of ['frozen','reverse','instant','live']) {
      param(t,'mode',mode);
      const r=t.read();
      for(const k of ['at','energy','length1','length2','debye']) close(r[k],live[k]);
      if(mode==='frozen') close(r.flux,0);
    }
    point(t,'structure',0,.75);
    close(t.read().at,record.images[0].s_mw);
    close(t.seek(t.end).read().at,record.images.at(-1).s_mw);
    assert.deepEqual(new Trial(reactions,t.snapshot()).state,t.state);
  }
});

test('Eight archived saddles have one unstable mode at both displacements and the FHF⁻ control has none', () => {
  const {R5,R6}=reaction.paths;
  for (const row of [...Object.values(reaction.paths),R5.ts2_dehydration,R6.ChB_CF_exch]) {
    assert.equal(row.hessian_cert.n_imag_h001,1);
    assert.equal(row.hessian_cert.n_imag_h002,1);
  }
  assert.equal(reaction.control.n_imag,0);
  assert.equal(reaction.control.single_well_confirmed,true);
  const t=new Trial(reactions,{initial:{path:'R6'}});
  assert.equal(t.read().barrier,null);
  close(t.read().gap,R6.ddE_ChB_minus_ChA_kcal);
  close(new Trial(reactions,{initial:{path:'R5'}}).read().second,R5.ts2_dehydration.barrier_vs_sep_kcal);
});

test('Barrier heights shifts the energy zero independently of the reaction links and preserves missing values', () => {
  const {R1,R2,R3,R4,R5}=reaction.paths;
  const heights={R1:R1.barrier_kcal,R2:R2.barrier_kcal,R3:R3.central_barrier_kcal,
    R4:R4.barrier_kcal,R5:R5.ts1_barrier_vs_sep_kcal,R6:null};
  const comparisons={R1:9.61,R2:4.1,R3:13.4,R4:24.5,R5:null,R6:null};
  close(R3.overall_barrier_kcal,R3.complexation_well_kcal+R3.central_barrier_kcal);
  for (const [path,height] of Object.entries(heights)) {
    const t=new Trial(reactions,{initial:{path}});
    const {columns,rows}=reactions.rows(t.state,t.params);
    const j=columns.indexOf('E − zero kcal/mol');
    assert.ok(j>=0);
    for (const [i,row] of rows.entries()) {
      point(t,'heights',i/(rows.length-1));
      const r=t.read();
      close(r.relative,r.energy+(height??0));
      close(r.relative,row[j]);
      assert.equal(row[j-1],cases[path].zero);
    }
    t.apply({id:'saddle'});
    param(t,'mode','frozen');
    const r=t.read();
    assert.equal(r.barrier,height);
    assert.equal(r.comparison,comparisons[path]);
    assert.equal(r.overallRef,path==='R3'?2.8:null);
    close(r.relative,height??0);
  }
});

test('The rigid scan keeps the C–N axis fixed while the second sharing channel falls and total midpoint density rises', () => {
  assert.equal(twist.maxDifference,0);
  const t=new Trial(torsion);
  const origin=twist.scan[0];
  const axis=origin.xyz[2].map((a,i)=>(a-origin.xyz[0][i])/distance(origin.xyz,0,2));
  const dot=(v,w)=>v.reduce((n,x,i)=>n+x*w[i],0);
  function projected(img,j) {
    const u=img.xyz[j].map((x,k)=>x-img.xyz[2][k]);
    return u.map((x,k)=>x-axis[k]*dot(u,axis));
  }
  for (const [i,img] of twist.scan.entries()) {
    const row=t.seek(i).read();
    assert.equal(row.angle,15*i);
    assert.deepEqual(img.xyz.slice(0,4),origin.xyz.slice(0,4));
    close(distance(img.xyz,0,2)*BOHR_ANGSTROM,row.length,1e-8);
    for (const j of [4,5]) {
      const x=projected(img,j), y=projected(origin,j);
      close(distance(img.xyz,2,j),distance(origin.xyz,2,j));
      close(dot(x,y)/dot(y,y),Math.cos(row.angle*Math.PI/180));
    }
    const payload=i?img.change:twist.referenceSection;
    assert.ok(payload.startsWith('b64:'));
    assert.equal(Buffer.from(payload.slice(4),'base64').length,2*twist.grid**2);
    close(row.mid,row.pixel,.000016);
    close(row.mid-origin.midpoint,row.delta,.00000041);
    close(row.mid,img.midpoint);
  }
  close(t.read().cost,24.8841454716,1e-9);
  close(origin.b2_pi_CN-t.read().pi,.1493098278086);
  assert.ok(t.read().mid>origin.midpoint);
});

test('The neutral-atom Debye calculation is rigid-motion invariant and agrees with a direct spherical average', () => {
  assert.equal(Object.keys(scatter.elements).length,10);
  for (const atom of Object.values(scatter.elements)) {
    assert.equal(atom.living.length,24);
    assert.equal(atom.frozen.length,24);
    assert.equal(atom.column.length,129);
  }
  const rows=cases.R2.atoms.map(s=>scatter.elements[s]);
  const xyz=geometry.paths.R2.xyz[13];
  const moved=xyz.map(([x,y,z])=>[z+6,-x-4,y+3]);
  for (const j of scatter.k.keys()) {
    close(debye([rows[0]],[[0,0,0]],j),rows[0].living[j]**2);
    assert.ok(debye(rows,xyz,j)>0);
    close(debye(rows,moved,j),debye(rows,xyz,j));
  }
  const j=15, n=16384, k=kAt(j)*BOHR_ANGSTROM;
  let direct=0;
  for (let i=0;i<n;i++) {
    const angle=i*Math.PI*(3-Math.sqrt(5)), z=1-2*(i+.5)/n, r=Math.sqrt(1-z*z);
    const x=r*Math.cos(angle), y=r*Math.sin(angle);
    let re=0,im=0;
    for (const [l,[a,b,c]] of xyz.entries()) {
      const phase=k*(a*x+b*y+c*z);
      re+=rows[l].living[j]*Math.cos(phase);
      im+=rows[l].living[j]*Math.sin(phase);
    }
    direct+=(re*re+im*im)/n;
  }
  close(debye(rows,xyz,j),direct,.001);
});
