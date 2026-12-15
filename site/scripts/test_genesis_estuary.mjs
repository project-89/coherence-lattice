import test from 'node:test';
import assert from 'node:assert/strict';
import {Trial} from '../src/js/genesis/engine.js';
import {origin} from '../src/js/genesis/world/origin.js';
import {decide,teach,gardenRows,DAY} from '../src/js/genesis/world/estuary.js';
import {rnd,DT,ETA,response} from '../src/js/genesis/world/field.js';

function task(initial={},seed=89,events=[]){
  return new Trial(origin,{initial:{start:'ear',...initial},seed,events:[{tick:0,id:'plant'},...events]},{bytes:0});
}
const gap=(x,y,e=2e-14)=>assert.ok(Math.abs(x-y)<e,`${x} vs ${y}`);

test('The old sheet, live ring and clock survive first planting',()=>{
  const t=new Trial(origin,{initial:{start:'ear'},seed:89},{bytes:0}).seek(28);
  const {f,ear}=t.state;
  const copy=structuredClone({f,ear});
  t.apply({id:'plant'});
  assert.equal(t.state.f,f);
  assert.equal(t.state.ear,ear);
  assert.deepEqual({f,ear},copy);
  t.seek(76);
  assert.equal(t.state.estuary.choice,0);
  assert.equal(t.state.estuary.revealed,null);
  t.seek(92);
  assert.equal(t.read().held,1);
  assert.equal(t.read().bankGap,0);
  t.advance();
  assert.ok(t.read().bankGap>0);
  const g=structuredClone(t.state.estuary);
  t.apply({id:'plant'});
  assert.deepEqual(t.state.estuary,g);
});

test('An intervention on demand cannot leak into the earlier choice, even for a trained ring',()=>{
  const a=task(),b=task({},89,[{tick:120,id:'reverse'}]);
  a.seek(183);b.seek(183);
  assert.deepEqual(a.state.ear,b.state.ear);
  assert.deepEqual(a.state.f,b.state.f);
  for(const name of ['choice','water','trace','strength','left','right','sent','revealed'])
    assert.deepEqual(a.state.estuary[name],b.state.estuary[name],name);
  assert.notEqual(a.state.estuary.choice,0);
  assert.equal(a.state.estuary.revealed,null);
  a.advance();b.advance();
  assert.equal(a.state.estuary.revealed,-b.state.estuary.revealed);
  assert.equal(a.read().tended,1);
  assert.equal(b.read().incorrect,1);
  assert.deepEqual(a.state.estuary.left,b.state.estuary.left);
  a.advance();b.advance();
  assert.notDeepEqual(a.state.estuary.left,b.state.estuary.left);
  assert.deepEqual(a.state.estuary.trace,b.state.estuary.trace);
});

test('Cutting the actuator changes only the consequence at first, then the ring via the water',()=>{
  const a=task(),b=task({motor:false});
  a.seek(167);b.seek(167);
  assert.deepEqual(a.state,b.state);
  a.advance();b.advance();
  assert.deepEqual(a.state.ear,b.state.ear);
  assert.equal(a.state.estuary.choice,b.state.estuary.choice);
  assert.equal(b.state.estuary.sent,0);
  assert.notDeepEqual(a.state.f.phase,b.state.f.phase);
  a.advance();b.advance();
  assert.notDeepEqual(a.state.ear.body.phase,b.state.ear.body.phase);
  a.seek(184);b.seek(184);
  assert.equal(a.read().watered,1);assert.equal(b.read().watered,0);
  assert.equal(b.read().tended,1);
  assert.ok(a.read().violet>b.read().violet);
});

test('Matched link and sensory cuts, shared last cue and swapped memories have different effects',()=>{
  const a=task(),b=task({freezePorts:true}),c=task({sense:'last'}),d=task({sense:'none'});
  for(const t of [a,b,c,d])t.seek(20);
  assert.deepEqual(c.state.ear,d.state.ear);
  assert.notDeepEqual(a.state.ear,d.state.ear);
  for(const t of [a,b,c,d])t.seek(48);
  assert.deepEqual(a.state.ear,b.state.ear);
  assert.notDeepEqual(c.state.ear,d.state.ear);
  for(const t of [a,b,c,d])t.seek(184);
  assert.equal(b.read().held,2);
  assert.equal(b.read().bankGap,0);
  assert.ok(b.state.ear.body.edges.some(k=>k!==b.params.strength));
  assert.equal(c.read().tended,1,'The final cue can signal the answer');
  const u=task({morning:'common'}),v=task({morning:'common',sense:'last'});
  const orders=new Set();
  for(let j=0;j<4;j++){
    for(const t of [u,v]){
      t.seek(DAY*j+20);
      orders.add(t.state.estuary.first);
      assert.equal(t.state.estuary.cue,-1);
      t.seek(DAY*j+26);
      assert.equal(t.state.estuary.cue,0);
    }
  }
  assert.deepEqual(orders,new Set([-1,1]));
  const swapped=task({},89,[{tick:164,id:'exchange'}]);
  const cut=task({},89,[{tick:164,id:'erasePorts'}]);
  swapped.seek(168);cut.seek(168);
  assert.equal(cut.read().preference,0);
  gap(swapped.read().preference,-a.read().preference);
});

test('The measured margin protects a choice. A teaching step has the stated signed gain.',()=>{
  const r=rnd(379);
  for(let trial=0;trial<300;trial++){
    const x=Float64Array.from({length:32},()=>r()*2-1);
    const l=x.map(()=>4*r()),u=x.map(()=>4*r());
    const v=decide(x,l,u);
    assert.equal(decide(x,l,l).choice,0);
    if(v.choice){
      const y=x.map(z=>z+v.radius*.999*(2*r()-1));
      assert.equal(decide(y,l,u).choice,v.choice);
    }
    const d=r()>.5?1:-1;
    const a=x.reduce((sum,z,i)=>sum+z*z*(response(l[i])+response(u[i])),0)/x.length;
    teach(x,l,u,d);
    const next=decide(x,l,u);
    gap(next.strength,(1-DT*ETA/4)*v.strength+DT*ETA*d*a);
    assert.ok(l.every(k=>k>=0&&k<=4)&&u.every(k=>k>=0&&k<=4));
  }
});

test('The daily ledger, control changes, water, scores and listening history replay from a seed',()=>{
  const t=task({},201,[{tick:177,id:'reverse'},{tick:180,id:'reverse'},
    {tick:305,id:'param',key:'sense',value:'none'},{tick:405,id:'param',key:'motor',value:false}]);
  t.seek(453);
  const s=structuredClone(t.state),g=s.estuary;
  const {columns,rows}=gardenRows(g);
  assert.equal(rows.length,4);
  assert.equal(g.correct+g.wrong+g.holds,4);
  assert.equal(g.correct,rows.filter(r=>r[3]===r[5]).length);
  assert.equal(g.delivered,rows.filter(r=>r[4]===r[5]).length);
  assert.equal(rows.filter(r=>r[1]===1).length,2);
  for(const r of rows){assert.equal(columns.length,r.length);assert.ok(r.every(Number.isFinite));}
  t.seek(40);t.seek(453);assert.deepEqual(t.state,s);
  const restored=new Trial(origin,JSON.parse(JSON.stringify(t.snapshot())));
  assert.deepEqual(restored.state,s);
});

import {byId} from '../src/js/genesis/atlas.js';
import {evaluatePad} from '../src/js/genesis/workbook.js';

test('Handoff changes the frame and units, preserving instantaneous garden pressure without a second lesson',()=>{
  for(const seed of [89,313]){
    const from=task({},seed,[{tick:70,id:'reverse'}]);
    for(const j of [0,63,64,83,111,149,168,175,189,210]){
      from.seek(j);
      const g=from.state.estuary,r=from.read();
      const carry=JSON.parse(JSON.stringify(from.transfer()));
      const to=new Trial(byId.get('organism'),{seed,carry},{bytes:0});
      assert.equal(to.read().lessons,r.days);
      assert.deepEqual(to.state.body.left,[...g.left]);
      assert.deepEqual(to.state.body.right,[...g.right]);
      assert.deepEqual(to.state.body.ring,[...from.state.ear.body.edges]);
      gap(r.pressure,to.read().pressure);
      if(j===168)gap(r.instant,r.preference);
      assert.equal(Math.abs(to.read().pressure)>r.converted,Math.abs(r.instant)>.01);
      assert.equal(to.read().flow,g.dawn>=48&&g.dawn<64?g.sent:0);
      assert.equal(to.read().probes,0);
      assert.ok(!('first' in carry||'polarity' in carry||'revealed' in carry));
    }
  }
});
test('The algebra scratchpad handles singular and inadmissible inverse problems',()=>{
  const q=evaluatePad(90,2,1);
  assert.equal(q.pull,2);assert.equal(q.inverse,1);
  gap(q.change,-.325);
  assert.equal(evaluatePad(-90,2,1).valid,false);
  assert.equal(evaluatePad(0,0,0).inverse,null);
  assert.equal(evaluatePad(0,0,0).valid,true);
  assert.equal(evaluatePad(0,0,0).threshold,null);
  assert.equal(evaluatePad(180,3,1).valid,false);
  assert.equal(evaluatePad(30,1,3).valid,false);
});
