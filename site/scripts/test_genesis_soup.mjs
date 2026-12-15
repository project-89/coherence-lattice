// Regress the browser solver against data from the C99 dynamics as well
// as independent geometric and intervention tests. No network or build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {defaults} from '../src/js/genesis/engine.js';
import instruments from '../src/js/genesis/soup/index.js';
import {prepare,evidence,init,step,measure,look,ropes,event,archive,rows} from '../src/js/genesis/soup/model.js';
import {N,L,LAST,neighbours,energy,scratch,advance,law,potential} from '../src/js/genesis/soup/lattice.js';
import {sharedMargin,vortices} from '../src/js/genesis/soup/topology.js';
import {linking,threads} from '../src/js/genesis/soup/threads.js';

const ins=instruments[0],base=defaults(ins);
const close=(actual,expected,eps=1e-10)=>assert.ok(Math.abs(actual-expected)<eps,`${actual} outside ${eps} of ${expected}`);
const go=(s,p,tick)=>{while(s.tick<tick&&!s.stalled)step(s,p);assert.equal(s.tick,tick);return s;};
const file=name=>readFileSync(new URL('../public/data/genesis/'+name,import.meta.url));

await prepare();
test('Twist · all native initial fields and all 448 confirmatory outcomes remain distinguishable',()=>{
  const {binary,fixtures,outcomes,outcomeColumns:keys}=evidence;
  assert.equal(createHash('sha256').update(file(binary.file)).digest('hex'),binary.sha256);
  assert.equal(Object.values(outcomes).flat().length,448);
  for(const rows of Object.values(outcomes)){
    assert.equal(rows.length,32);
    assert.deepEqual(rows.map(r=>r[keys.indexOf('seed_idx')]),Array.from({length:32},(_,i)=>i));
  }
  const count=id=>outcomes['L16_'+id+'_Skyrme'].filter(r=>r[keys.indexOf('persistent_B1')]).length;
  assert.deepEqual(['PBC_Living','OBC_Living','PBC_Frozen','PBC_IndepLiving'].map(count),[19,0,13,12]);
  assert.deepEqual(fixtures.filter(x=>x.ramp).map(t=>t.seed_idx),[0,5,8]);
  for(const [i,f] of fixtures.entries()){
    assert.equal(ins.record({studyIndex:i},base,'resolution').start,String(i));
    if(f.ramp){
      assert.equal(ins.record({archiveCol:f.seed_idx},base,'cohorts').start,String(i));
      const row=outcomes.L16_PBC_Living_Skyrme[f.seed_idx];
      assert.equal(row[keys.indexOf('E_full')],f.archived.E_full);
    }
  }
  for(const s of [{archiveRow:1},{archiveCol:1}])assert.equal(ins.record(s,base,'cohorts'),null);
  const refinement=evidence.refinements.fixtures.map(f=>f.runs.map(x=>x.end.B_int));
  assert.equal(refinement.flat().length,37);
  assert.equal(refinement.filter(x=>x[0]!==x[1]).length,6);
  assert.equal(refinement.filter(x=>x[1]!==x[2]).length,5);
  assert.deepEqual(refinement[2],[-1,-2,-2,-2,-2]);
  assert.deepEqual(refinement[3],[1,1,0,1,1]);
});

function closed(w){
  // Flux out of every elementary cube is zero, with periodic neighbours.
  let failures=0;
  for(let i=0;i<N;i++){
    let d=0;
    for(let axis=0;axis<3;axis++)d+=w[3*neighbours[6*i+2*axis]+axis]-w[3*i+axis];
    if(d!==0)failures++;
  }
  assert.equal(failures,0);
}
function reference(s,p,ref){
  const a=look(s,p);
  close(s.t,ref.t,2e-12);
  close(s.energy.total,ref.E_full,1e-7);
  close(s.energy.quartic,ref.E4,1e-7);
  close(a.sum,ref.B_keast11,1e-8);
  close(a.mean,ref.mean_K,5e-12);
  assert.deepEqual([a.degree,a.other,a.segments],[ref.B_int,ref.alt_B_int,ref.n_vortex_segs]);
  closed(a.edges);closed(a.foldEdges);
  if(!a.failed)assert.equal(a.degree,a.foldDegree);
  if(!a.bad)assert.equal(a.changes,0);
}
test('Twist · 66 independent C99 checkpoints, both spin diagonals, clock flux, live K and energy',()=>{
  let checks=0;
  for(const [id,f] of evidence.fixtures.entries()){
    const p={...base,start:String(id)},s=init(p,38);
    for(let t=0;t<=LAST;t++){
      const old=s.energy.total;
      if(t)step(s,p);
      assert.ok(s.energy.total<=old+1e-12*Math.abs(old)&&!s.stalled);
      const ref=f.checkpoints[s.n];
      if(ref){reference(s,p,ref);checks++;}
    }
    assert.equal(s.first,f.archived.B_int_mid);
    assert.equal(archive(s,p),f.archived);
    assert.equal(look(s,{...p,mask:'face'}).kept,512);
  }
  assert.equal(checks,66);
});

test('Twist · independent directional derivatives, reversible inspection and frozen baseline',()=>{
  const p={...base,start:'new'},s=go(init(p,7),p,9),grad=scratch();
  const e=energy(s,s,grad);
  for(const [xs,g,id] of [[s.q,grad.dq,12],[s.u,grad.du,62],[s.q,grad.dq,4*N-4]]){
    const a=xs[id],b=xs[id+1];
    function at(t){
      xs[id]=a*Math.cos(t)-b*Math.sin(t);
      xs[id+1]=a*Math.sin(t)+b*Math.cos(t);
      return energy(s,s).total;
    }
    const h=.0001;
    close((at(h)-at(-h))/(2*h),-b*g[id]+a*g[id+1],1e-5);
    xs[id]=a;xs[id+1]=b;
  }
  for(const k of [.012,.72,2.03])close((potential(k+1e-5)-potential(k-1e-5))/2e-5,1/(3*law(k)),1e-8);
  const frozen=structuredClone(s);
  measure(s,p);rows(s,p);ropes(s,{...p,latitude:-60});look(s,{...p,mask:'all'});
  assert.deepEqual(s,frozen);
  assert.deepEqual(energy(s,s),e);
  advance(frozen,{...p,frozen:true});
  assert.deepEqual(frozen.k,s.k);
  advance(s,p);
  assert.ok(s.k.some((v,i)=>v!==frozen.k[i]));
  assert.deepEqual(s.q,frozen.q);
  assert.equal(archive(frozen,{...p,frozen:true}),null);
});

// Compare signed crossings to the integral of solid angle over the two
// polygons. Use the same compact lift, with no projection onto a plane.
const dot=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];
const minus=(x,y)=>x.map((v,i)=>v-y[i]);
function angle(a,b,c) {
  const [x,y,z]=[a,b,c].map(v=>Math.hypot(...v));
  const det=a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);
  return 2*Math.atan2(det,x*y*z+dot(a,b)*z+dot(b,c)*x+dot(c,a)*y);
}
function gauss({loops,center}){
  const [a,b]=loops.map(([line])=>line.map(v=>v.map((x,i)=>x+L*Math.round((center[i]-x)/L))));
  let total=0;
  for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++){
    const r=minus(b[j-1],a[i-1]),s=minus(b[j-1],a[i]),t=minus(b[j],a[i]),u=minus(b[j],a[i-1]);
    total+=angle(r,s,t)+angle(t,u,r);
  }
  return total/(4*Math.PI);
}
test('Twist · two independent signs, no open-loop assertion, step sensitivity',()=>{
  for(const [start,sign] of [['2',-1],['7',1]]){
    const p={...base,start},s=go(init(p,30),p,LAST),r=ropes(s,p);
    assert.equal(r.link,sign);close(gauss(r),sign);
    assert.equal(linking(r.loops[0][0].slice(1),r.loops[1][0]),null);
    const f=look(s,p),after=threads(f.Q,p.longitude,p.latitude);
    if(after.link!=null)close(gauss(after),after.link);
    const half={...p,half:true},t=go(init(half,30),half,LAST);
    reference(t,half,evidence.refinements.fixtures[+start].runs[1].end);
    assert.equal(archive(t,half),null);
    close(t.t,s.t);assert.equal(t.n,2*s.n);
  }
});

test('Twist · holding one winding does not protect another, or the energy, or a later state',()=>{
  const p=base,s=go(init(p,10),p,140);
  const keep=structuredClone(s);
  event(s,p,{id:'pool'});
  assert.equal(s.folds,1);
  assert.deepEqual(s.k,keep.k);
  assert.deepEqual(vortices(s.u).winding,vortices(keep.u).winding);
  assert.equal(look(s,p).degree,look(keep,p).degree);
  go(s,p,LAST);go(keep,p,LAST);
  assert.equal(archive(s,p),null);
  assert.deepEqual([measure(s,p).segments,measure(keep,p).segments],[262,270]);
  const weak={...p,mask:'spin'},a=look(keep,weak);
  assert.deepEqual([a.degree,a.foldDegree,a.foldSegments,a.changes,a.failed],[-1,-1,208,364,0]);
  assert.ok(a.bad>0);
  event(keep,weak,{id:'pool'});
  assert.equal(keep.refused,1);
  const m=measure(keep,p);
  assert.deepEqual([m.pooled,m.changes,m.cuts,m.uncertain],[383,0,0,0]);
  close(m.delta/m.energy,.5488755,1e-6);
  const energyBefore=keep.energy.total;
  event(keep,p,{id:'pool'});
  close(keep.energy.total-energyBefore,m.delta);
  assert.equal(ropes(keep,p).link,-1);
  const spin=new Float64Array(16).fill(0);
  for(const j of [0,4,8,12])spin[j]=1;
  assert.equal(sharedMargin(spin,spin,0,4,8,12),1);
  assert.ok(sharedMargin(spin,spin.map(x=>-x),0,4,8,12)<0);
});

test('Twist · independent dyadic checks, an additional target and four exact planar projections',()=>{
  const x=JSON.parse(execFileSync(process.execPath,['scripts/genesis_soup_exact.mjs']));
  assert.equal(x.pooled,383);
  assert.equal(x.phases.changes,0);
  for(const field of [x.fine,x.fold]){
    assert.deepEqual([field.degree,field.link],[-1,-1]);
    assert.equal(field.mixed.length,4);
  }
});
