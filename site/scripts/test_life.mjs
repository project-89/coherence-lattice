import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tissue, sites, edges, history, step, measure, disturb, LAST_TICK, SHOCK_TICK} from '../src/js/physics/life-model.js';

test('one symmetric bond per pair of unit neighbours, no central forcing',()=>{
  const links=new Set(edges.map(([i,j])=>Math.max(i,j)+','+Math.min(i,j)));
  assert.equal(links.size,edges.length);
  let n=0;
  for(let i=0;i<sites.length;i++) for(let j=0;j<i;j++) {
    const d=Math.hypot(sites[i].x-sites[j].x,sites[i].y-sites[j].y);
    if(Math.abs(d-1)<1e-8) n++;
  }
  assert.equal(n,edges.length);
  const f=tissue(), control=tissue({adaptive:false});
  assert.deepEqual(f.z,control.z);
  assert.deepEqual(f.cue,control.cue);
  for(let i=0;i<sites.length;i++) if(Math.abs(f.axis[i])<7) assert.equal(f.cue[i],0);
  step(f);step(control);assert.deepEqual(f.z,control.z);
});

test('internal pulls cancel in the absence of an external or local torque',()=>{
  const f=tissue({feedback:false}); f.t=21; disturb(f,-4,0);
  const sum=()=>f.z.reduce((a,b)=>a+b,0);
  const before=sum(); step(f);
  assert.ok(Math.abs(sum()-before)<1e-10);
});

test('changing the recording for repair has no effect on the clock dynamics',()=>{
  const a=tissue(), b=tissue();
  disturb(a,-4,0); disturb(b,-4,0);
  b.patch.before.fill(0);
  for(let i=0;i<120;i++){step(a);step(b);}
  assert.deepEqual(a.z,b.z); assert.deepEqual(a.k,b.k);
});
test('the named observation survives a halved step, with a genuine reversal at the seam',()=>{
  for(const [angle,radius,counts] of [[0,2.7,[25,22]],[90,1.5,[0,7]]]){
    for(const [i,adaptive] of [true,false].entries()) {
      const f=tissue({adaptive,angle});
      for(let j=0;j<LAST_TICK*2;j++){
        if(j===SHOCK_TICK*2) disturb(f,-4,0,radius);
        step(f,.05);
      }
      const {frames}=history({adaptive,angle,radius});
      assert.equal(frames[SHOCK_TICK].restored,0);
      assert.equal(frames[LAST_TICK].restored,counts[i]);
      assert.ok(Math.abs(measure(f).restored-counts[i])<=1);
      assert.ok(f.k.every(k=>k>0 && k<=1+1e-10));
      if(!adaptive) assert.ok(f.k.every(k=>k===1));
    }
  }
});
test('removing the local preference weakens contrast in both conditions',()=>{
  for(const adaptive of [true,false]) {
    const at=feedback=>history({feedback,adaptive}).frames[SHOCK_TICK-1].contrast;
    assert.ok(at(true)-at(false)>.4);
  }
});
test('each symbol is explained and six lessons are present',()=>{
  const load=name=>readFileSync(new URL('../src/physics/life/'+name,import.meta.url),'utf8');
  const keys=[...load('lab.html').matchAll(/symbol=(life_\w+)/g)].map(m=>m[1]);
  assert.deepEqual(keys.sort(),Object.keys(JSON.parse(load('symbols.json'))).sort());
  assert.equal(JSON.parse(load('chapter.json')).lessons.length,6);
});
