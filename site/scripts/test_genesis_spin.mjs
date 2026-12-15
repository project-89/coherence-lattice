import assert from 'node:assert/strict';
import test from 'node:test';
import katex from 'katex';
import {Trial} from '../src/js/genesis/engine.js';
import {mathOptions,parseMath} from '../src/js/genesis/symbols.js';
import {handoff} from '../src/js/genesis/scale/handoff.js';
import ranging from '../src/js/genesis/spacetime/ranging.js';
import lab from '../src/js/genesis/spin/index.js';
import {alignment,bonds,face,inv,mul,positions,response,routes} from '../src/js/genesis/spin/lattice.js';

const [spin]=lab;
const close=(x,y,eps=2e-12)=>assert.ok(Math.abs(x-y)<=eps,x+' differs from '+y);
const vector=(x,y,eps)=>x.forEach((v,i)=>close(v,y[i],eps));
const set=(t,key,value)=>t.apply({id:'param',key,value});
const degrees=Math.PI/180;

test('Spin guide has clickable equations and scoped, pinned formal references',()=>{
  assert.deepEqual(lab.map(m=>m.id),['spin']);
  assert.match(spin.science.method,/PRELIMINARY \/ EXPLORATORY/);
  assert.match(spin.science.limits,/prescribed connection/);
  for(const [i,eq] of spin.science.equations.entries()){
    const {tex,lexicon}=parseMath('spin',i,eq);
    const html=katex.renderToString(tex,mathOptions);
    assert.equal(Object.keys(lexicon).length,Object.keys(eq.terms).length);
    for(const name of Object.keys(lexicon)) assert.ok(html.includes('data-symbol="'+name+'"'));
  }
  for(const p of spin.science.proofs){
    assert.equal(p.rev,'8991bf39354599224e3a1d93f606bccffdbddafa');
    assert.equal(p.repo,'foundation');
    assert.ok(p.file.endsWith('/'+p.decl.split('.').at(-2)+'.lean'));
  }
});

test('The loop is built from both paths, with the signed SU(2) result intact',()=>{
  assert.equal(bonds.length,144);
  for(const [turn,axes] of [[0,90],[90,0],[90,90],[180,90],[67,31],[149,74]]){
    const t=new Trial(spin,{initial:{turn,axes}});
    const a=axes*degrees, h=turn*degrees/2, z=Math.sin(a)*Math.sin(h)**2;
    const expected=[Math.cos(h)**2-Math.cos(a)*Math.sin(h)**2, Math.cos(a/2)*Math.sin(2*h),0,z];
    for(const flip of [false,true]){
      if(flip)t.apply({id:'swap'});
      for(const [i] of positions.entries()){
        t.state.selected=i;
        assert.ok(face(i).includes(i));
        const {P,Q,W,gap,angle}=routes(t.state);
        vector(flip?Q:P,expected);
        vector(flip?P:Q,[...expected.slice(0,3),-z]);
        close(gap,2*z); close(W,1-2*z*z);
        close(angle,2*Math.acos(Math.abs(1-2*z*z))/degrees);
      }
    }
    if(turn===180&&axes===90){
      close(t.read().angle,0); close(t.read().W,-1); close(t.read().gap,2);
    }
  }
});

// Independent of the power series. The SU(2) Haar weight is sin²(theta).
// Pair theta with pi-theta before summation to avoid cancellation near K=0.
function haar(k) {
  let sum=0, mass=0;
  for(let i=0;i<256;i++){
    const t=(i+.5)*Math.PI/512, x=Math.cos(t), w=Math.sin(t)**2;
    sum+=w*x*Math.sinh(2*k*x);
    mass+=w*Math.cosh(2*k*x);
  }
  return sum/mass;
}
test('Adaptive spin response matches the Haar integral throughout the live interval',()=>{
  for(const k of [0,1e-7,.01,.17,.8,1.2,2.4,2.9,3])close(response(k),haar(k),3e-15);
  close(response(1e-7)/1e-7,.5);
  const t=new Trial(spin);
  const s=t.state, c=bonds.map((_,e)=>alignment(s,s.live,e));
  t.advance();
  s.live.K.forEach((v,e)=>close(v,1.2+.04*.65*(c[e]*haar(1.2)-.4)));
  assert.deepEqual(s.live.q,s.fixed.q);
  t.advance(); assert.notDeepEqual(s.live.q,s.fixed.q);
  for(const i of [120,360,900]){
    t.seek(i);
    for(const q of [...s.live.q,...s.fixed.q])close(Math.hypot(...q),1);
    assert.ok(s.live.K.every(k=>k>0 && k<3));
    assert.ok(s.fixed.K.every(k=>k===1.2));
  }
});

test('A common axis gives the scalar twisted clock step with reciprocal torques',()=>{
  const t=new Trial(spin,{initial:{axes:0,turn:91},seed:37});
  t.seek(11);
  const s=t.state;
  const phase=s.live.q.map(([a,b])=>Math.atan2(b,a));
  const speed=s.omega.slice();
  bonds.forEach(({i,j,d},e)=>{
    const twist=d===2 ? 0 : 91*degrees/2;
    const torque=s.live.K[e]*Math.sin(phase[j]-phase[i]-twist);
    speed[i]+=torque;speed[j]-=torque;
  });
  t.advance();
  s.live.q.forEach((q,i)=>{
    const next=phase[i]+.04*speed[i];
    vector(q,[Math.cos(next),Math.sin(next),0,0]);
  });
});

test('Three body components agree with independent differences of the bond energy',()=>{
  const t=new Trial(spin,{seed:7}).seek(35);
  t.apply({id:'frame'});
  const s=structuredClone(t.state);
  t.advance();
  for(const i of [0,21,53,63]){
    const q=s.live.q[i], after=t.state.live.q[i];
    const v=mul(inv(q),after);
    const rate=Math.atan2(Math.hypot(...v.slice(1)),v[0])/.04;
    for(let d=1;d<4;d++){
      const energy=a=>{
        const rot=[Math.cos(a),0,0,0]; rot[d]=Math.sin(a);
        const row={q:s.live.q.slice()};row.q[i]=mul(q,rot);
        return bonds.reduce((sum,b,e)=>b.i===i||b.j===i?sum-s.live.K[e]*alignment(s,row,e):sum,0);
      };
      const h=1e-5;
      const pull=(energy(-h)-energy(h))/(2*h);
      close(rate*v[d]/Math.hypot(...v.slice(1)),pull+(d===1?s.omega[i]:0),2e-9);
    }
  }
});

test('Site-dependent frame changes commute with dynamics, interventions and pulse projection',()=>{
  const t=new Trial(spin,{seed:163}).seek(25), g=t.fork();
  g.apply({id:'frame'});
  assert.notDeepEqual(g.state.live.q,t.state.live.q);
  assert.notDeepEqual(g.state.U,t.state.U);
  for(const k of [25,38,85,140]){
    for(const r of [t,g]){
      r.seek(k);
      if(k===38)r.apply({id:'point',view:'routes',x:.37,y:.75});
      if(k===85){set(r,'turn',130);r.apply({id:'swap'});}
    }
    for(const key of ['W','gap','live','frozen','link','error'])close(g.read()[key],t.read()[key]);
    for(const arm of ['live','fixed']){
      g.state[arm].q.forEach((q,i)=>vector(q,mul(g.state.frame[i],t.state[arm].q[i])));
      vector(g.state[arm].K,t.state[arm].K);
    }
    for(const key of ['P','Q'])vector(routes(g.state)[key],routes(t.state)[key]);
    vector(g.transfer().profile,t.transfer().profile);
  }
  g.apply({id:'frame'});
  g.state.live.q.forEach((q,i)=>vector(q,t.state.live.q[i]));
});

test('A point kick reaches only its nearest neighbours after one simultaneous update',()=>{
  const t=new Trial(spin).seek(72), b=t.fork();
  b.apply({id:'point',view:'pair',x:21.5/64,y:.75});
  for(let step=0;step<=2;step++){
    for(const arm of ['live','fixed'])for(const [i,pos] of positions.entries()){
      const distance=pos.reduce((d,x)=>d+Math.abs(x-1),0);
      if(distance>step) assert.deepEqual(t.state[arm].q[i],b.state[arm].q[i]);
      if(distance===step) assert.notDeepEqual(t.state[arm].q[i],b.state[arm].q[i]);
    }
    t.advance();b.advance();
  }
  const prior=routes(b.state);
  b.apply({id:'point',view:'sphere',x:.5,y:.25});
  vector(routes(b.state).Q,prior.P);
});

test('Pulse handoff, paired data export and every preset replay without hidden state',()=>{
  const carry={family:'pulse',profile:Array.from({length:32},(_,i)=>(i-16)/17),order:.24};
  for(const preset of spin.presets){
    const t=new Trial(spin,{initial:preset.params,events:preset.events,carry});
    vector(t.transfer().profile,carry.profile);
    t.seek(240);
    if(preset.params.axes===0){close(t.read().gap,1);close(t.read().W,.5);}
    const before=structuredClone(t.state);
    const {columns,rows}=spin.rows(t.state,t.params);
    assert.deepEqual(Object.keys(t.read()),Object.keys(spin.metrics));
    assert.equal(rows.length,144);
    for(const row of rows){
      assert.equal(row.length,columns.length);
      assert.ok(row.every(v=>typeof v==='string'||Number.isFinite(v)));
    }
    for(const [col,key] of [['K_live','link'],['c_live','live'],['c_fixed','frozen']]){
      close(rows.reduce((sum,r)=>sum+r[columns.indexOf(col)],0)/rows.length,t.read()[key]);
    }
    assert.ok(spin.probe(t.state,t.params));
    assert.doesNotThrow(()=>new Trial(spin,{carry:t.transfer()}));
    assert.deepEqual(t.state,before);
    t.apply({id:'frame'});t.apply({id:'kick'});t.seek(310);
    const replay=new Trial(spin,JSON.parse(JSON.stringify(t.snapshot())),{bytes:0});
    assert.deepEqual(t.state,replay.state);
    assert.deepEqual(t.seek(104).seek(310).state,replay.state);
  }
});

test('A scale pulse enters the two middle layers and seeds both wave trials before preparation',()=>{
  const incoming=new Trial(handoff).seek(37).transfer();
  const t=new Trial(spin,{carry:incoming});
  vector(t.transfer().profile,incoming.profile);
  t.seek(120);
  t.apply({id:'frame'});
  const outgoing=t.transfer();
  assert.notDeepEqual(outgoing.profile,incoming.profile);
  const wave=new Trial(ranging,{carry:outgoing,initial:{prepare:0}});
  for(const {f} of [wave.state.live,wave.state.fixed]){
    const start=Math.floor(f.h/2)*f.w;
    for(let i=0;i<f.w;i++)assert.equal(f.phase[start+i],Math.PI*outgoing.profile[Math.floor(32*(i+.5)/f.w)]);
  }
});
