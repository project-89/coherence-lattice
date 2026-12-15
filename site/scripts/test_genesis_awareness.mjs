import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ready} from '../src/js/genesis/atlas.js';
import {Trial} from '../src/js/genesis/engine.js';
const evidence=JSON.parse(readFileSync('public/data/genesis/awareness.json'));

test('A matched sham vanishes, the cut excludes spread and the untouched ring keeps adapting',async()=>{
  const i=await ready('response');
  const sham=new Trial(i,{initial:{amplitude:0}});
  const live=new Trial(i);
  const k=live.state.arms[1].ring.slice();
  for(let j=0;j<200;j++){
    if(j===115)live.apply({id:'point',x:.96,y:.2});
    assert.equal(sham.read().rms,0);
    assert.equal(live.read().severed,0);
    if(j===46)assert.ok(live.read().reach>.015);
    for(const cut of live.state.breaks)for(const g of live.state.arms.slice(2))assert.equal(g.ring[cut],0);
    live.advance();sham.advance();
  }
  assert.notDeepEqual(live.state.arms[1].ring,k);
  assert.ok(live.state.history.length<=108);
});
test('A two-pulse difference can survive a linear control until single responses are removed',async()=>{
  const i=await ready('sequence');
  const launch=initial=>new Trial(i,{initial,cursor:i.end}).read();
  const linear=launch({rule:'linear'}), living=launch({});
  const justAfter=new Trial(i,{initial:{rule:'linear'},cursor:6}).read();
  assert.ok(justAfter.naive>.08&&justAfter.contrast<1e-14);
  assert.ok(linear.naive>.002);
  assert.ok(linear.contrast<5e-14);
  assert.ok(living.contrast>.05);
  assert.ok(launch({rule:'sine'}).contrast>0);
  assert.ok(launch({lag:0}).contrast<1e-14);
  assert.ok(launch({a:8,b:8}).contrast<1e-14);
  const reverse=launch({a:2,b:1});
  assert.ok(Math.abs(living.forward-reverse.back)<1e-13);
  assert.ok(Math.abs(living.late-reverse.late)<1e-13);
});
test('Every conjunction is counted directly from the archived synthetic outcomes',async()=>{
  const i=await ready('decoys');
  const masks=positive=>evidence.synthetic.filter(x=>x.positive===positive).flatMap(x=>x.mask);
  const count=(positive,k)=>masks(positive).filter(x=>(x&k)===k).length;
  for(let mask=0;mask<32;mask++){
    const initial=Object.fromEntries(i.controls.map((c,j)=>[c.id,Boolean(mask&(1<<j))]));
    const v=new Trial(i,{initial}).read();
    assert.equal(v.hits,count(true,mask));
    assert.equal(v.wrong,count(false,mask));
    assert.equal(v.hits+v.missed,masks(true).length);
  }
  assert.deepEqual([count(true,15),count(false,15),count(false,1)],[98,0,99]);
});
test('Passive data retain every matched control and all negative outcomes',async()=>{
  const i=await ready('passive');
  assert.equal(evidence.human.length,16);
  for(let j=0;j<3;j++)for(const [n,row] of evidence.human.entries()){
    const t=new Trial(i,{initial:{measure:n+1,control:String(j)}});
    const r=t.read();
    assert.equal(r.raw,row.raw);
    assert.equal(r.wake,row.controls[j].wakeGap);
    assert.equal(r.rem,row.controls[j].remGap);
    assert.equal(r.cleared,0);
  }
});
