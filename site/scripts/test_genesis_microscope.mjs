import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import katex from 'katex';
import {Trial,parameters,series} from '../src/js/genesis/engine.js';
import {parseMath,mathOptions} from '../src/js/genesis/symbols.js';
import {exactResponse} from '../src/js/genesis/world/field.js';
import {spinResponse} from '../src/js/genesis/scale/recovery.js';
import instruments from '../src/js/genesis/microscope/index.js';
import {L,dt,interpolant,conductance,expand} from '../src/js/genesis/microscope/model.js';

const [m]=instruments;
await m.prepare();
const data=JSON.parse(await readFile(new URL('../public/data/genesis/scale.json',import.meta.url)));
const trial=(initial={},cursor=0)=>new Trial(m,{initial,cursor});
const close=(x,y,tol=1e-12)=>assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=tol,x+' differs from '+y);
const xyz=(x,y,z,n)=>x+n*(y+n*z);
const angle=(g,i)=>Math.atan2(g.y[i],g.x[i]);
const all=['fine','rigid','series'];

test('One microscope, two scoped Module 92 theorems and clickable equations',()=>{
  assert.deepEqual(instruments.map(x=>x.id),['microscope']);
  assert.deepEqual(m.science.proofs.map(x=>x.decl.split('.').at(-1)),[
    'kirchhoff_series_conductance_variational_and_dispersion_law','block_dispersion_identities']);
  for(const proof of m.science.proofs){
    assert.equal(proof.rev,data.revision);
    assert.equal(proof.file,'Foundation/Rung2_Matter_3D/AdaptiveMetaOscillatorCoarseGrainingAndScaleHandoff.lean');
  }
  for(const [i,eq] of m.science.equations.entries()){
    const {lexicon,tex}=parseMath(m.id,i,eq);
    const html=katex.renderToString(tex,mathOptions);
    assert.equal(Object.keys(lexicon).length,Object.keys(eq.terms).length);
    for(const key in lexicon)assert.ok(html.includes('data-symbol="'+key+'"'));
  }
  assert.match(m.science.method,/PRELIMINARY \/ EXPLORATORY/);
  assert.match(m.science.limits,/uniform positive/);
  assert.match(m.science.limits,/Refold borrows/);
  for(const p of m.presets){
    const t=new Trial(m,{initial:p.params,events:p.events});
    assert.deepEqual(Object.keys(t.read()),Object.keys(m.metrics));
    assert.ok(m.probe(t.state,t.params));
  }
});

test('Both live great-circle solvers independently reproduce all six D2 endpoint fits',()=>{
  assert.equal(data.waves.length,6);
  for(const row of data.waves){
    const t=trial({group:row.group,block:String(row.b)});
    const {state:s}=t;
    assert.equal(s.fine.n,L);
    close(s.ref.r.reduce((n,r)=>n+r,0)/s.ref.r.length,row.mean_R0);
    const fineRate=4*s.k0*Math.sin(Math.PI/L)**2;
    close(fineRate,row.lam_fine_analytic);
    const sample=Math.round(1/(2*dt*fineRate));
    assert.equal(sample,row.group==='U1'?299:333);
    assert.equal(t.seek(sample-1).read().d2,null);
    const v=t.seek(sample).read();
    close(v.time,dt*sample);
    close(v.fineRate,row.lam_fine_meas);
    close(-Math.log(v.rigidFraction)/v.time,row.lam_rigid);
    close(-Math.log(v.seriesFraction)/v.time,row.lam_kirchhoff);
    close(v.rigidRatio,row.ratio_rigid_over_fine);
    close(v.seriesRatio,row.ratio_kirchhoff_over_fine);
    close(v.rigidLinear,row.expected_rigid_b_Sb);
    close(v.seriesLinear,row.exact_discrete_Sb_factor);
    assert.ok(v.d2!==null&&v.d2<1e-12);
    assert.ok(v.order>.999&&v.seriesGap<v.rigidGap);
    assert.ok(v.rigidRatio>1&&v.seriesRatio<1);
    assert.ok(v.fineK!==s.k0&&v.face!==s.k0&&v.inside!==s.k0);
    assert.equal(t.seek(sample+1).read().d2,v.d2);
  }
});

test('High amplitude reverses the ranking at fixed wavelength and model time',()=>{
  const weak=trial({mode:'3'},80).read();
  const strong=trial({mode:'3',amplitude:1.5},80).read();
  assert.ok(weak.seriesGap<weak.rigidGap);
  assert.ok(strong.seriesGap>strong.rigidGap&&strong.unresolved>.2);
  assert.equal(weak.d2,null);
  assert.equal(strong.d2,null);
  close(strong.seriesLinear,weak.seriesLinear);
  const hidden=trial({block:'8',mode:'4',amplitude:.9},0);
  const v=hidden.read();
  close(v.rigidGap,0);close(v.seriesGap,0);close(v.seriesLoss,v.unresolved);
  assert.ok(v.unresolved>.6);
  for(const a of [v,hidden.seek(80).read()]){
    for(const key of ['fineRate','rigidRatio','seriesRatio','seriesLinear','d2'])assert.equal(a[key],null);
  }
});

test('Full cubes agree with the exact symmetry reduction and retain both transverse bonds',()=>{
  for(const [group,R] of [['U1',exactResponse],['SU2',spinResponse]]){
    const fast=interpolant(group);
    for(let j=0;j<=10000;j++)close(fast(j*.0003),R(j*.0003),5e-15);
    const line=trial({group,block:'4',amplitude:1.5,mode:'3'}),cube=line.fork();
    for(const k of all)expand(cube.state[k]);
    line.seek(3);cube.seek(3);
    for(const k of all){
      const g=cube.state[k],reduced=line.state[k];
      assert.equal(g.x.length,g.n**3);assert.equal(g.k.length,3*g.n**3);
      for(const key of k==='series'?['x','y','k','inside']:['x','y','k']){
        let max=0;
        g[key].forEach((v,i)=>{max=Math.max(max,Math.abs(v-reduced[key][i%reduced[key].length]));});
        assert.ok(max<2e-14,k+' '+key+' drift '+max);
      }
    }
    close(cube.read().seriesGap,line.read().seriesGap);
    close(cube.read().rigidLoss,line.read().rigidLoss);
  }
});

// Independent angular retraction calculation. Visit all six neighbours of
// each site, unlike the forward-edge paired Cartesian updates in the solver.
function angularStep(g,b,kind) {
  const n=g.n;
  const model=kind==='series',N=n**3;
  const start=Float64Array.from(g.x,(_,i)=>angle(g,i));
  function stage(theta,K,interior,h) {
    const next=new Float64Array(N),bond=new Float64Array(3*N),ki=new Float64Array(N);
    for(let i=0;i<N;i++){
      let omega=0;
      for(let axis=0;axis<3;axis++){
        const stride=n**axis,coord=Math.floor(i/stride)%n;
        for(const sign of [-1,1]){
          const j=i+stride*(((coord+sign+n)%n)-coord),e=3*(sign===1?i:j)+axis;
          const delta=theta[j]-theta[i];
          const G=model?1/(1/K[e]+(b-1)*(1/interior[i]+1/interior[j])/2):K[e];
          omega+=G*Math.sin(delta)/b;
          if(sign===1){
            const c=b===1?Math.cos(delta):g.r[i]*g.r[j]*Math.cos((G/K[e])*Math.acos(Math.cos(delta)));
            bond[e]=g.k[e]+h*.5*(c*exactResponse(K[e])-K[e]/3);
          }
        }
      }
      if(model)ki[i]=g.inside[i]+h*.5*(g.r[i]**2*exactResponse(interior[i])-interior[i]/3);
      const d=theta[i]-start[i];
      next[i]=start[i]+Math.atan2(h*omega*Math.cos(d),1-h*omega*Math.sin(d));
    }
    return [next,bond,ki];
  }
  return stage(...stage(start,g.k,g.inside,dt/2),dt);
}

test('A local turn reaches six neighbours across periodic boundaries, with separate trajectories',()=>{
  const t=trial({layer:0,turn:1.3},35),v=t.read(),untouched=t.fork();
  t.apply({id:'point',view:'wave',x:0,y:0});
  t.apply({id:'turn'});
  assert.equal(t.read().rigidRatio,null);
  close(t.read().seriesGap,v.seriesGap);
  for(const kind of all){
    const g=t.state[kind],n=g.n,width=kind==='fine'?4:1;
    assert.equal(g.x.length,n**3);
    for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const a=angle(untouched.state[kind],x);
      close(angle(g,xyz(x,y,z,n)),a+(x<width&&y<width&&z<width?1.3:0));
    }
  }
  const expected=all.map(kind=>angularStep(t.state[kind],kind==='fine'?1:4,kind));
  t.advance();untouched.advance();
  for(const [k,kind] of all.entries()){
    const g=t.state[kind],n=g.n,w=kind==='fine'?4:1;
    const [theta,bonds,inside]=expected[k];
    let err=0;
    theta.forEach((v,i)=>{err=Math.max(err,Math.abs(v-angle(g,i)));});
    bonds.forEach((v,i)=>{err=Math.max(err,Math.abs(v-g.k[i]));});
    if(kind==='series')inside.forEach((v,i)=>{err=Math.max(err,Math.abs(v-g.inside[i]));});
    assert.ok(err<1e-13,kind+' RK2 error '+err);
    for(const x of [n-1,w])for(const i of [xyz(x,0,0,n),xyz(0,x,0,n),xyz(0,0,x,n)]){
      assert.ok(angle(g,i)>angle(untouched.state[kind],i%n));
    }
  }
});

test('A matched patch has the identical fine history at all three block widths',()=>{
  const trials=['2','4','8'].map(block=>trial({block,layer:17,turn:.6},20));
  for(const t of trials){
    t.apply({id:'point',view:'wave',x:.14,y:.93});
    const previous=t.fork();
    t.apply({id:'patch'});
    for(const kind of all){
      const g=t.state[kind];
      let affected=0;
      for(let i=0;i<g.x.length;i++){
        const delta=angle(g,i)-angle(previous.state[kind],i%g.n);
        if(Math.abs(delta)>.1){affected++;close(delta,.6);}
      }
      assert.equal(affected,(g.n/4)**3);
    }
    assert.equal(t.read().seriesRatio,null);
    const range=t.state.extent;
    t.seek(23);
    close(t.state.extent,range);
  }
  for(const other of trials.slice(1)){
    assert.deepEqual(other.state.fine,trials[0].state.fine);
    assert.deepEqual(other.transfer(),trials[0].transfer());
    assert.notEqual(other.read().seriesGap,trials[0].read().seriesGap);
  }
});

test('The reported loss agrees with a direct fine sum, and an explicit refold resets only mean errors',()=>{
  const t=trial({block:'4',layer:0},5);
  t.apply({id:'point',view:'wave',x:0,y:0});t.apply({id:'turn'});t.seek(12);
  const {fine,series,rigid,b}=t.state;
  for(const [g,key] of [[series,'seriesLoss'],[rigid,'rigidLoss']]){
    let cost=0;
    for(let z=0;z<L;z++)for(let y=0;y<L;y++)for(let x=0;x<L;x++){
      const i=xyz(x,y,z,L),a=xyz(Math.floor(x/b),Math.floor(y/b),Math.floor(z/b),L/b);
      cost+=(fine.x[i]-g.x[a])**2+(fine.y[i]-g.y[a])**2;
    }
    close(t.read()[key],Math.sqrt(cost/L**3));
  }
  const old=structuredClone(fine),loss=t.read().unresolved;
  t.apply({id:'refold'});assert.deepEqual(fine,old);
  const v=t.read();
  close(v.rigidGap,0);close(v.seriesGap,0);close(v.seriesLoss,loss);
  assert.ok(loss>0);
  let inside=0,face=0;
  for(let z=0;z<b;z++)for(let y=0;y<b;y++)for(let x=0;x<b;x++){
    const e=3*xyz(x,y,z,L);
    if(x===b-1)face+=fine.k[e];else inside+=fine.k[e];
    if(y!==b-1)inside+=fine.k[e+1];
    if(z!==b-1)inside+=fine.k[e+2];
  }
  close(v.face,face/b**2);close(v.inside,inside/(3*b*b*(b-1)));
  close(conductance(2,2,2,b),2/b);
  close(conductance(2,0,2,b),0);
  t.advance();assert.ok(t.read().seriesGap>0);
});

test('Frozen controls, paired histories, checkpoints, block rows and the pulse path are reproducible',()=>{
  const t=trial({frozen:true,group:'SU2'},120);
  const root=t.fork();
  t.apply({id:'param',key:'turn',value:-.5});
  t.apply({id:'param',key:'layer',value:28});
  t.apply({id:'point',view:'wave',x:.98,y:.8});
  t.apply({id:'turn'});t.seek(123);
  for(const k of all)assert.ok(t.state[k].k.every(x=>Math.abs(x-t.state.k0)<1e-14));
  assert.ok(t.state.series.inside.every(x=>Math.abs(x-t.state.k0)<1e-14));
  assert.equal(root.state.fine.x.length,L);
  const snapshot=JSON.parse(JSON.stringify(t.snapshot()));
  const values=t.read(),before=structuredClone(t.state),carry=t.transfer();
  const out=m.rows(t.state,t.params);
  assert.equal(out.rows.length,values.coarse);
  assert.ok(out.rows.every(row=>row.length===out.columns.length));
  assert.deepEqual(before,t.state);
  t.seek(0).seek(123);
  assert.deepEqual(t.state,before);
  assert.deepEqual(new Trial(m,snapshot,{bytes:0}).state,before);
  assert.deepEqual(Array.from(series(m,snapshot,120)).map(r=>r.tick),[0,120,123]);
  assert.equal(carry.profile.length,32);
  const folded=new Trial(m,{carry});
  assert.equal(folded.read().fineRate,null);
  for(let i=0;i<L;i++)close(folded.transfer().profile[i],carry.profile[i]);
  const cancel={family:'pulse',profile:Array.from({length:L},(_,j)=>j%2),order:0};
  const balanced=new Trial(m,{carry:cancel,initial:parameters(m,{block:'2'})});
  assert.equal(balanced.read().undefinedMeans,16**3);
  assert.equal(balanced.read().rigidGap,null);
  close(balanced.read().unresolved,Math.SQRT2);
});
