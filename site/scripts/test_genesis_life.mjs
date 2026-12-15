import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import {Trial,defaults,contact} from '../src/js/genesis/engine.js';
import {parseMath,mathOptions} from '../src/js/genesis/symbols.js';
import {DT,ETA,TAU,wrap,exactResponse,projections} from '../src/js/genesis/world/field.js';
import {sites,edges} from '../src/js/physics/life-model.js';
import lab from '../src/js/genesis/life/index.js';
import {W,H,period,short,advance,wave,kick,feeler,sample,localWater} from '../src/js/genesis/life/pool.js';

const [tissue,pool]=lab;
const close=(a,b,eps=1e-12)=>assert(Math.abs(a-b)<=eps,a+' ≠ '+b);
const change=(trial,key,value)=>trial.apply({id:'param',key,value});
const act=(trial,id)=>trial.apply({id});
function finite(x){
  if(typeof x==='number')assert(Number.isFinite(x));
  else if(x && typeof x==='object'){
    if(ArrayBuffer.isView(x))assert(x.every(Number.isFinite));
    else Object.values(x).forEach(finite);
  }
}

test('Both instruments expose complete controls, clickable symbols and reproducible observations',()=>{
  for(const ins of lab){
    assert.equal(ins.kind,'model');
    assert(ins.steps.length>=3&&ins.views.length>=2&&ins.point);
    assert.match(ins.science.method,/PRELIMINARY \/ EXPLORATORY/);
    assert(ins.science.limits.length>100&&ins.science.challenge.length>60);
    for(const [k,eq] of ins.science.equations.entries()){
      const {tex,lexicon}=parseMath(ins.id,k,eq);
      const html=katex.renderToString(tex,mathOptions);
      assert.equal(Object.keys(lexicon).length,Object.keys(eq.terms).length);
      for(const key of Object.keys(lexicon))assert(html.includes('data-symbol="'+key+'"'));
    }
    for(const preset of ins.presets){
      if(preset.view)assert(ins.views.some(([id])=>id===preset.view));
      const run=new Trial(ins,{initial:preset.params,events:preset.events||[]});
      run.seek(Math.max(24,run.tape.horizon+5));
      const before=structuredClone(run.state);
      assert.deepEqual(Object.keys(run.read()),Object.keys(ins.metrics));
      assert(ins.probe(run.state,run.params).length>12);
      const table=ins.rows(run.state,run.params);
      assert(table.rows.length>0&&table.rows.every(r=>r.length===table.columns.length));
      finite(table);finite(run.read());finite(run.state);
      for(const tone of ins.sound(run.state,run.params)){
        assert(tone.hz>=60&&tone.hz<=900&&Math.abs(tone.pan)<=1&&tone.level>=0&&tone.level<=1);
      }
      assert.deepEqual(contact(pool,run.transfer()),run.transfer());
      assert.deepEqual(run.state,before);
    }
    for(const c of ins.controls) {
      const values=c.options?.map(([id])=>id)??(typeof c.value==='boolean'?[true,false]:[c.min,c.max]);
      for(const v of values){
        const run=new Trial(ins,{initial:{[c.id]:v}});
        for(const action of ins.actions)act(run,action.id);
        for(const [view] of ins.views)for(const x of [0,.5,1])run.apply({id:'point',view,x,y:1-x});
        run.seek(6);finite(run.state);finite(run.read());
      }
    }
  }
});

test('The two tissue comparisons agree off the seam and separate on it',()=>{
  for(const [axis,radius,turned,near,fixed,old] of [[0,2.7,25,25,22,25],[90,1.5,7,2,7,0]]){
    const initial={axis,radius};
    const t=new Trial(tissue,{initial});
    assert.equal(t.read().near,null);
    t.seek(350);
    const before=structuredClone(t.state);
    act(t,'turn');
    assert.equal(t.read().near,0);
    assert.equal(t.read().fixed,0);
    assert.equal(t.read().leak,0);
    for(const key of ['live','fixed']){
      assert.deepEqual(t.state.control[key],before[key]);
      assert.notEqual(t.state[key].z.buffer,t.state.control[key].z.buffer);
      assert.notEqual(t.state[key].k.buffer,t.state.control[key].k.buffer);
    }
    t.seek(740);
    const m=t.read();
    assert.deepEqual([m.turned,m.near,m.fixed,m.old,m.oldFixed,m.since],[turned,near,fixed,old,fixed,390]);
    assert(t.state.fixed.k.every(k=>k===1));
    assert(t.state.live.k.some(k=>k<.2));
    const omitted=new Trial(tissue,{initial,cursor:740});
    for(const key of ['live','fixed'])assert.deepEqual(t.state.control[key],omitted.state[key]);
    const rows=tissue.rows(t.state).rows;
    assert.equal(rows.length,2*sites.length);
    for(const key of ['live','fixed']){
      const sheet=rows.filter(r=>r[0]===key);
      const bonds=sheet.flatMap(r=>[r[10],r[12],r[14]]).filter(Number.isFinite);
      assert.equal(bonds.length,edges.length);
      const matches=sheet.filter(r=>r[9]&&Math.abs(wrap(r[6]-r[7]))<Math.PI/8).length;
      assert.equal(matches,key==='live'?near:fixed);
      const outside=sheet.filter(r=>!r[9]&&Math.abs(wrap(r[6]-r[7]))>=Math.PI/8).length;
      assert.equal(outside,key==='live'?m.leak:m.leakFixed);
    }
  }
});

test('Each new reference omits only the most recent disturbance and never drives a cell',()=>{
  const t=new Trial(tissue,{initial:{jitter:.42},seed:130});
  t.seek(33);act(t,'centre');t.seek(169);
  const earlier=t.fork();act(t,'turn');
  const altered=t.fork();
  altered.state.control.live.z.fill(-2.6);
  altered.state.control.live.k.fill(.3);
  altered.state.live.patch.before.fill(.61);
  for(const r of [earlier,t,altered]){
    change(r,'preference',false);r.seek(260);
  }
  assert.equal(t.state.trial,2);
  assert.deepEqual(t.state.control.live.z,earlier.state.live.z);
  assert.deepEqual(t.state.control.fixed.z,earlier.state.fixed.z);
  assert.deepEqual(t.state.live.z,altered.state.live.z);
  assert.deepEqual(t.state.live.k,altered.state.live.k);
});

test('Periodic water matches the direct sine sum and exact circular link response',()=>{
  const t=new Trial(pool,{seed:142});
  const f=t.state.live.f;
  for(let i=0;i<f.count;i++){
    f.east[i]=.1+.02*(i%180);f.south[i]=3-.013*(i%200);
  }
  const a=structuredClone(f);
  wave(f,t.params.spread);
  let total=0;
  for(let i=0;i<f.count;i++){
    const x=i%W,y=Math.floor(i/W);
    const L=period(x-1,W)+y*W,R=period(x+1,W)+y*W,U=x+period(y-1,H)*W,D=x+period(y+1,H)*W;
    const pull=a.east[i]*Math.sin(a.phase[R]-a.phase[i])+a.south[i]*Math.sin(a.phase[D]-a.phase[i])+
      a.east[L]*Math.sin(a.phase[L]-a.phase[i])+a.south[U]*Math.sin(a.phase[U]-a.phase[i]);
    const free=1.23+t.params.spread*a.speed[i];
    close(f.phase[i],wrap(a.phase[i]+DT*(free+pull)));
    total+=f.dx[i]-free;
    for(const [key,j] of [['east',R],['south',D]]){
      const k=a[key][i];
      close(f[key][i],k+DT*ETA*(Math.cos(a.phase[j]-a.phase[i])*exactResponse(k)-k/4),2e-11);
    }
  }
  close(total,0,1e-10);
});

test('Kicks, vector interpolation and distance use both wrap seams',()=>{
  const t=new Trial(pool);
  const f=t.state.live.f;
  f.phase.fill(0);kick(f,0,0,1,2);
  for(let i=0;i<f.count;i++){
    const corner=(i%W===0||i%W===W-1)&&(i<W||i>=W*(H-1));
    close(f.phase[i],corner?.5:0);
  }
  const copy=structuredClone(f);copy.phase.fill(0);kick(copy,W,H,1,2);
  assert.deepEqual(f.phase,copy.phase);
  f.phase.fill(Math.PI-.01);f.phase[W-1]=-Math.PI+.01;
  projections(f);
  close(sample(f,0,.5,Math.PI/2),Math.cos(.01));
  close(sample(f,W,.5,Math.PI/2),Math.cos(.01));
  close(sample(f,.5,.5,0),Math.sin(.01));
  close(short(.04-(W-.01),W),.05);close(short(H-.06,H),-.06);
  close(wrap(TAU),0);
});

test('All swimmers see the old water even when a neighbour emits in their neighbourhood',()=>{
  const t=new Trial(pool);
  const {live,twin}=t.state;
  const [a,b]=live.bodies;
  b.x=a.x;b.y=a.y;b.yaw=a.yaw;a.heart=Math.PI-.001;
  twin.bodies=structuredClone(live.bodies);
  const [x,y]=feeler(a,-1);
  close(Math.hypot(x-a.x,y-a.y),a.radius*Math.hypot(1.65,1.52));
  advance(live,t.params);advance(twin,t.params,'quiet');
  assert(live.bodies[0].pulses===1&&twin.bodies[0].pulses===0);
  assert.notDeepEqual(live.f.phase,twin.f.phase);
  for(const [i,v] of live.bodies.entries()){
    for(const key of ['left','right','heart','kl','kr','x','y','yaw'])assert.equal(v[key],twin.bodies[i][key]);
  }
  advance(live,t.params);advance(twin,t.params,'quiet');
  assert.notEqual(live.bodies[1].left,twin.bodies[1].left);
  assert.equal(live.bodies[1].x,twin.bodies[1].x);
});

test('The close-up samples current water after a tap and predicts both side torques',()=>{
  const t=new Trial(pool,{cursor:74});
  const {f,bodies}=t.state.live;
  const b=bodies[t.state.selected];
  const before=t.read().left;
  act(t,'stir');
  const m=t.read();
  assert.notEqual(m.left,before);
  for(const [side,name] of [[-1,'left'],[1,'right']]){
    const [u,v]=localWater(f,...feeler(b,side));
    assert(Math.hypot(u,v)<=1+1e-12);
    close(m[name],t.params.sense*(v*Math.cos(b[name])-u*Math.sin(b[name])));
  }
  const old=structuredClone(b);
  t.advance();
  close(b.left,wrap(old.left+DT*(old.free+m.left+.2*old.kl*Math.sin(old.heart-old.left))));
  close(b.right,wrap(old.right+DT*(old.free+m.right+.2*old.kr*Math.sin(old.heart-old.right))));
});

test('The solitary swimmer and the neighbour cut isolate different feedback paths',()=>{
  const solo=new Trial(pool,{initial:{alone:true,control:'quiet'},cursor:230});
  assert.equal(solo.state.live.bodies.length,1);
  assert(solo.read().total>0&&solo.read().distance>0);
  const alone=new Trial(pool,{initial:{alone:true,control:'others'},cursor:230});
  assert.deepEqual(solo.state.live,alone.state.live);
  assert.deepEqual(alone.state.live,alone.state.twin);
  const others=new Trial(pool,{initial:{control:'others'},cursor:230});
  assert(others.read().focusGap>0);
  const {focus,twin}=others.state;
  twin.bodies.forEach((b,i)=>assert(i===focus?b.pulses>0:b.pulses===0));
  change(others,'inspect',true);
  const first=others.state.live.bodies[0];
  others.apply({id:'point',x:first.x/W,y:first.y/H,view:'water'});
  assert.equal(others.state.selected,0);assert.equal(others.state.focus,focus);
  act(others,'match');assert.equal(others.state.focus,0);
  assert.deepEqual(others.state.live,others.state.twin);
  assert.equal(others.read().elapsed,0);
});

test('No sensing leaves positions identical against the wake cut while the water differs',()=>{
  const t=new Trial(pool,{initial:{sense:0,control:'quiet'},seed:311});
  for(let i=0;i<4;i++){
    act(t,'stir');t.seek(t.tick+90);
    assert.equal(t.read().distance,0);
    assert(t.read().field>0);
  }
  change(t,'sense',1.2);change(t,'control','same');
  assert.deepEqual(t.state.live,t.state.twin);
  t.apply({id:'point',view:'tracks',x:.05,y:.92});t.seek(510);
  assert.deepEqual(t.state.live,t.state.twin);
  change(t,'control','fixed');
  const fixed=structuredClone(t.state.twin);
  t.seek(660);
  assert.notDeepEqual(fixed.f.east,t.state.twin.f.east);
  assert.deepEqual(fixed.bodies.map(b=>[b.kl,b.kr]),t.state.twin.bodies.map(b=>[b.kl,b.kr]));
  assert(t.read().distance>0);
  change(t,'control','quiet');change(t,'wake',0);t.seek(750);
  assert.deepEqual(t.state.live,t.state.twin);
});

test('At seed 89 strong sensing can weaken body links while the water links grow',()=>{
  const run=sense=>new Trial(pool,{seed:89,initial:{control:'fixed',sense},cursor:600}).read();
  const mild=run(.8),strong=run(2.8);
  assert(mild.bodyLinks>.8&&strong.bodyLinks<.8);
  assert(mild.links>1&&strong.links>1);
});

test('Tapes replay around checkpoints, fork independently and carry only pulse data',()=>{
  const carry={family:'pulse',order:.31,profile:Array.from({length:32},(_,i)=>(i-16)/16)};
  for(const ins of lab){
    const t=new Trial(ins,{carry,seed:0xffffffff});
    const {live,fixed,twin}=t.state;
    if(ins===tissue){
      const row=sites.flatMap(({y},i)=>y===0?[i]:[]);
      row.forEach((i,j)=>close(live.z[i],Math.PI*carry.profile[Math.floor((j+.5)*32/row.length)]));
      assert.deepEqual(live.z,fixed.z);
    }else{
      for(let i=0;i<W;i++)close(live.f.phase[i+W*H/2],Math.PI*carry.profile[Math.floor((i+.5)*32/W)]);
      assert.deepEqual(live,twin);
    }
    t.seek(121);act(t,ins.actions[0].id);
    t.seek(145);t.apply({id:'point',x:.625,y:.431,view:ins.views[0][0]});
    t.seek(240);act(t,ins.actions[1].id);
    t.seek(291);
    const original=structuredClone(t.state);
    const other=t.fork();
    act(other,ins.actions[0].id);other.seek(350);
    assert.deepEqual(t.state,original);
    t.seek(130);t.seek(291);assert.deepEqual(t.state,original);
    const replay=new Trial(ins,JSON.parse(JSON.stringify(t.snapshot())),{bytes:0});
    assert.deepEqual(replay.state,original);
    assert.deepEqual(replay.read(),t.read());
    const pulse=t.transfer();
    assert.deepEqual(Object.keys(pulse).sort(),['family','order','profile']);
    for(const next of lab)assert.deepEqual(contact(next,pulse),pulse);
    assert.deepEqual(t.params,defaults(ins));
  }
});
