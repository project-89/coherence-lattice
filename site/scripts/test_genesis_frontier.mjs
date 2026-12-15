import test from 'node:test';
import assert from 'node:assert/strict';
import {Trial} from '../src/js/genesis/engine.js';
import {frontier} from '../src/js/genesis/scale/frontier.js';
import {END,HALF,PATCH,SIZE,atFarBank,readCell} from '../src/js/genesis/scale/front.js';
import {DT,ETA,exactResponse} from '../src/js/genesis/world/field.js';

const make=(initial={},events=[],carry)=>new Trial(frontier,{initial,events,carry,seed:89},{bytes:0});
const near=(x,y,e=5e-11)=>assert.ok(Math.abs(x-y)<e,x+' != '+y);
test('Independent sine and full Bessel evaluation at exceptional cells, seam and ordinary background',()=>{
  const t=make({tile:'8',texture:'noise'});
  const old=t.state;
  const samples=[[0,0],[-5,2],[2,4],[0,-4],[7,1],[-9,-8],[8,-1],[520,2]];
  function step(x,y) {
    const get=(i,j)=>readCell(old,i,j);
    const here=get(x,y),e=get(x+1,y),w=get(x-1,y),n=get(x,y-1),s=get(x,y+1);
    const vel=here.speed+[[e,here.east],[s,here.south],[w,w.east],[n,n.south]]
      .reduce((d,[c,k])=>d+k*Math.sin(c.phase-here.phase),0);
    const change=(c,k)=>k+DT*ETA*(Math.cos(c.phase-here.phase)*exactResponse(k)-.25*k);
    return {phase:here.phase+DT*vel,speed:here.speed,east:change(e,here.east),south:change(s,here.south)};
  }
  for(let j=0;j<8;j++){
    const expected=samples.map(([x,y])=>step(x,y));
    t.advance();
    samples.forEach(([x,y],i)=>{
      const actual=readCell(t.state,x,y);
      for(const [key,v] of Object.entries(expected[i]))
        near(actual[key],v,key==='phase'||key==='speed'?4e-15:5e-11);
    });
  }
});

test('The one-step Lean counterexample can be reached from both front panel presets',()=>{
  for(const [j,expected,misses] of [[1,0,4],[2,.04,0]]){
    const pre=frontier.presets[j];
    const t=make(pre.params,pre.events);
    assert.equal(t.read().eastern,0);
    t.advance();
    assert.equal(t.read().referenceEast,.04);
    assert.equal(t.read().eastern,expected);
    assert.equal(t.read().misses,misses);
  }
});

test('Exact local growth and checked trimming agree for all sites and give the same remote phases',()=>{
  const wide=make({boundary:'safe'}),trim=make(),blind=make({boundary:'shut'});
  for(let tick=1;tick<=END;tick++){
    for(const t of [wide,trim,blind])t.advance();
    const a=wide.read(),b=trim.read();
    assert.equal(a.misses,0);assert.equal(b.misses,0);
    assert.equal(a.window,2*(4+tick)+1);
    assert.equal(a.states,a.copies+a.window**2);
    assert.ok(b.states<=a.states);
    assert.equal(a.near,b.near);assert.equal(a.far,b.far);
    assert.equal(a.changes,b.changes);
    assert.ok(blind.read().misses>0);
  }
  assert.equal(blind.read().first,1);
  assert.ok(blind.read().error>.01);
  assert.ok(trim.read().saving>90);
  assert.ok(trim.read().states<wide.read().states/2);
});
test('Cones fit even at the worst permitted boundary, with multiple touches, and the audit can be omitted',()=>{
  assert.ok(PATCH+frontier.controls.find(x=>x.id==='brush').max+END<HALF);
  const events=[{tick:0,id:'point',x:1,y:0},{tick:1,id:'point',x:0,y:1},
    {tick:10,id:'param',key:'fixed',value:true},{tick:17,id:'point',x:.8,y:.66},
    {tick:21,id:'param',key:'fixed',value:false}];
  for(const tile of ['4','32']){
    const p={tile,texture:'noise',brush:6};
    const a=make(p,events),b=make({...p,audit:false},events);
    a.seek(END);b.seek(END);
    assert.equal(a.read().largest,0);
    assert.equal(b.state.dense,undefined);
    assert.equal(b.read().misses,null);
    assert.equal(b.read().error,null);
    assert.deepEqual(a.state.local,b.state.local);
    assert.deepEqual(a.state.bg,b.state.bg);
    const data=b.snapshot();
    b.seek(4);b.seek(END);
    assert.deepEqual(b.state,new Trial(frontier,data).state);
  }
});
test('Arbitrary-precision shift retains the exact integer offset beyond 2⁵³',()=>{
  const t=make({tile:'32',touch:false,depth:112}).seek(12);
  assert.equal(t.state.r,-1);assert.equal(t.read().states,32**2);
  for(let x=-9;x<=14;x++){
    const v=readCell(t.state,x,-7),u=atFarBank(t.state,112,x,-7);
    assert.equal(BigInt(u.x),(1n<<117n)+BigInt(x));
    assert.equal(v.phase,u.phase);assert.equal(v.speed,u.speed);
    assert.equal(v.east,u.east);assert.equal(v.south,u.south);
  }
  t.apply({id:'touch'});
  assert.ok(t.read().gap>2);
  const {rows}=frontier.rows(t.state);
  assert.equal(rows.length,SIZE**2);
  assert.ok(rows.every(r=>r.at(-1)===0));
});
