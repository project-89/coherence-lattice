import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {boost,interval,relation,fan,flashes,comparison} from '../src/js/physics/spacetime-model.js';
import {destination,extract} from './extract_spacetime.mjs';
const data=JSON.parse(readFileSync(destination));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' differs from '+b);

test('Lorentz transformations preserve intervals, light speed and causal order',()=>{
  for(let i=-80;i<=80;++i){
    const beta=i/100;
    for(const event of Object.values(flashes)){
      const q=boost(event,beta);
      close(interval(event),interval(q));
      assert.equal(relation(event),relation(q));
      const reverse=boost(q,-beta);
      close(reverse.t,event.t);close(reverse.x,event.x);
      if(relation(event)!=='spacelike')assert.ok(q.t>0);
    }
    const flash=boost(flashes.light,beta);
    close(flash.t,flash.x);
  }
  close(boost(flashes.apart,.4).t,0);
  assert.ok(boost(flashes.apart,.41).t<0);
  assert.throws(()=>boost(flashes.light,1),RangeError);
});
test('every triangle remains equilateral when folded and turned',()=>{
  const gap=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));
  for(let n=3;n<=6;n++){
    const {tip,rim,deficit}=fan(n,.75);
    for(let i=0;i<n;i++){
      close(gap(tip,rim[i]),1);
      close(gap(rim[i],rim[(i+1)%n]),1);
    }
    close(deficit,360-60*n);
    if(n===6)close(tip[2],0);
  }
});
test('the adaptive parameter histories converge more closely than their shape scores',()=>{
  assert.equal(data.runs.length,8);
  for(const start of data.starts)assert.equal(data.runs.filter(r=>r.start===start).length,2);
  for(const r of data.runs){
    assert.equal(r.trace.length,85);
    assert.ok(Math.abs(r.trace.at(-1)[0]-data.fixed[0])<.02);
    assert.ok(Math.abs(r.trace.at(-1)[1]-data.fixed[1])<.004);
    if(r.score>.94 || r.fixedScore>.94)assert.equal(r.start,'Coh57');
  }
  assert.equal(comparison(data.runs,'score'),2);
  assert.equal(comparison(data.runs,'fixedScore'),1);
});
test('both archived sources are represented verbatim in the selected fields',()=>{
  const missing=data.sources.map(s=>s.path).filter(path=>!existsSync(new URL('../../'+path,import.meta.url)));
  assert.ok(missing.length===0,'Missing pinned Foundation source files: '+missing.join(', ')+'. Run "make init-all" (or "make init-platonic") from the repository root to initialize the foundation submodule, then rerun this test.');
  assert.deepEqual(extract(),data);
});
