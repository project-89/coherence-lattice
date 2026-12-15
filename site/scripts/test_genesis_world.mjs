import test from 'node:test';
import assert from 'node:assert/strict';
import {Trial} from '../src/js/genesis/engine.js';
import {byId} from '../src/js/genesis/atlas.js';
import {DT,ETA,wrap,integrate,observe,exactResponse,response,field} from '../src/js/genesis/world/field.js';

const close=(a,b,tol=1e-12)=>assert.ok(Math.abs(a-b)<=tol,`${a} ≠ ${b} (tolerance ${tol})`);
const origin=(initial={},seed=89)=>new Trial(byId.get('origin'),{initial,seed},{bytes:0});

test('The sheet is a simultaneous reciprocal U(1) update on open boundaries',()=>{
  close(exactResponse(1),.4463899658965345);
  close(exactResponse(4),.8635226110245506);
  for(let j=0;j<=65536;j++)close(response(4*j/65536),exactResponse(4*j/65536),5e-10);
  const f=field(5,7,1.25);
  for(let i=0;i<f.count;i++) {f.phase[i]=i*.3; f.speed[i]=.5+i*.001;}
  const last=f.phase.slice();
  integrate(f);
  const right=1.25+DT*ETA*(Math.cos(.3)*response(1.25)-.3125);
  let sum=0;
  for(let i=0;i<f.count;i++){
    const x=i%f.w,y=Math.floor(i/f.w);
    const force=1.25*((+(x+1<f.w)-+(x>0))*Math.sin(.3)+(+(y+1<f.h)-+(y>0))*Math.sin(1.5));
    close(f.phase[i],last[i]+DT*(f.speed[i]+force));
    close(f.east[i],x===4?0:right);
    if(y===6)assert.equal(f.south[i],0);
    sum+=f.dx[i]-f.speed[i];
  }
  close(sum,0);
  const a=observe(f);
  for(let i=0;i<f.count;i++)f.phase[i]+=Math.PI*.7;
  const b=observe(f);
  for(const k in a)close(a[k],b[k]);
});

test('Every expansion preserves all existing hands, rates, times and internal links exactly',()=>{
  const t=origin({size:'192'});
  let counter=0;
  for(const size of [2,12*12,96*96,192*192]){
    t.seek(t.tick+5);
    if(counter++)t.apply({id:'pulse'});
    const old=t.state.f, clock=t.tick;
    t.apply({id:'grow'});
    const f=t.state.f;
    assert.equal(f.t,clock);
    assert.equal(f.count,size);
    const x=Math.floor((f.w-old.w)/2),y=Math.floor((f.h-old.h)/2);
    for(let j=0;j<old.h;j++)for(let i=0;i<old.w;i++){
      const src=i+j*old.w,dst=x+i+(y+j)*f.w;
      for(const k of ['phase','speed'])assert.equal(old[k][src],f[k][dst]);
      if(i+1<old.w)assert.equal(old.east[src],f.east[dst]);
      if(j+1<old.h)assert.equal(old.south[src],f.south[dst]);
    }
  }
  assert.deepEqual(new Trial(t.instrument,t.snapshot()).read(),t.read());
});

test('The whole unbroken journey reaches a live listening ring without resetting time',()=>{
  const t=origin({journey:true,size:'192'});
  for(const [n,count] of [[52,1],[53,2],[155,144],[240,9216],[361,36864],[475,36896],[557,36896]]){
    t.seek(n);
    assert.equal(t.state.f.t,n);
    assert.equal(t.read().count,count);
  }
  assert.equal(t.state.ear.t,82);
  assert.equal(t.state.ear.pulses,1);
  assert.equal(t.read().trace,0);
  t.advance();
  assert.ok(t.read().trace>0);
  t.seek(585);
  assert.ok(t.read().echo>0);
  assert.equal(t.state.follow,null);
  assert.equal(new Set(t.state.ear.ports).size,32);
  for(const arr of [t.state.f.south,t.state.f.east,t.state.ear.body.joint,t.state.ear.body.edges])
    for(const k of arr)assert.ok(k>=0&&k<=4);
  const sent=t.transfer();
  assert.equal(sent.family,'garden');
  assert.equal(sent.lessons,0);
  assert.deepEqual(sent.ring,Array.from(t.state.ear.body.edges));
  const expected=t.read();
  t.seek(472).seek(585);
  assert.deepEqual(t.read(),expected);
});

test('The listener feels the old field. The full reaction returns only once',()=>{
  const live=origin({start:'ear'}).seek(8);
  const cut=origin({start:'ear',reply:false});
  const snapshot=live.snapshot();
  const ear=live.state.ear;
  const body=ear.body;
  const f=live.state.f;
  live.apply({id:'touch'});
  const past=structuredClone(live.state);
  const iso=structuredClone(f); integrate(iso);
  live.advance();
  const earlier=past.ear.body;
  for(let i=0;i<32;i++){
    const j=ear.ports[i];
    const q=ear.lift[i],a=ear.ports[i];
    close(q,earInput(i,a));
    close(f.phase[j]-iso.phase[j],-DT*q);
    const pull=k=>earlier.edges[k]*Math.sin(earlier.phase[(k+1)%32]-earlier.phase[k]);
    close(wrap(body.phase[i]-earlier.phase[i]),DT*(earlier.speed[i]+pull(i)-pull((i+31)%32)+q));
  }
  function earInput(i,j){return earlier.joint[i]*Math.sin(past.f.phase[j]-earlier.phase[i]);}
  const re=new Trial(live.instrument,snapshot);
  re.advance();
  assert.deepEqual(re.state.ear.body,ear.shadow);
  cut.seek(60);
  assert.equal(cut.read().echo,0);
  live.seek(60);
  assert.ok(live.read().trace>1e-5);
  const saved=structuredClone(ear.body);
  live.apply({id:'param',key:'equalize',value:true});
  assert.equal(live.read().trace,0);
  assert.deepEqual(ear.body,saved);
  for(let i=0;i<32;i+=4){
    const parts=ear.lift.slice(i,i+4);
    if(ear.margin[i]>1e-12)assert.ok(parts.every(v=>v>0)||parts.every(v=>v<0));
  }
});

test('A matched pulse separates histories only when the living links carry information',()=>{
  const i=byId.get('witness');
  for(const initial of [{},{erase:true},{fixed:true},{amplitude:0}]){
    const t=new Trial(i,{initial,cursor:72});
    assert.equal(t.read().phase,0);
    t.advance();
    if(!Object.keys(initial).length){
      close(t.read().phase,.011581588994914462);
      assert.ok(t.read().link>.14);
    }else {
      assert.equal(t.read().link,0);
      assert.equal(t.read().phase,0);
      t.seek(120);
      assert.equal(t.read().phase,0);
    }
  }
});

test('In the same frame a blind average can lose the sign of a tip. Every guarded reading survives.',()=>{
  const w=origin({start:'water'}).seek(42);
  const initial=structuredClone(w.state.f);
  const read=()=>w.instrument.rows(w.state,w.params,'lens').rows;
  const data=read();
  assert.equal(data.length,4096);
  assert.equal(w.read().representatives,1024);
  assert.equal(w.read().lost,0);
  assert.ok(data.every(row=>row.at(-1)===0));
  w.apply({id:'param',key:'blind',value:true});
  assert.equal(w.read().representatives,16);
  assert.equal(w.read().lost,1221);
  assert.equal(read().filter(([,x,y,sine,h,n,a,b])=>(sine>h)!==(b>h)).length,1221);
  w.apply({id:'param',key:'blind',value:false});
  assert.deepEqual(read(),data);
  w.apply({id:'point',view:'lens',x:1,y:0});
  assert.equal(w.state.selected,79+16*96);
  assert.deepEqual(w.state.f,initial);
  w.apply({id:'turnHere'});
  initial.phase[w.state.selected]+=w.params.angle;
  assert.deepEqual(w.state.f,initial);
  assert.equal(w.read().lost,0);
  assert.equal(w.tick,42);
  const replay=new Trial(w.instrument,w.snapshot());
  assert.deepEqual(replay.state,w.state);
});

test('Every ancestral ball covers its leaf, including at the seam and under a full turn',()=>{
  for(const startShape of ['tides','scatter','even','vortex']){
    const w=origin({start:'water',foldSize:'64',startShape},155);
    for(const step of [0,7,28]){
      w.seek(step);
      const {levels}=w.state.lens;
      for(let i=0;i<4096;i++){
        for(let layer=1;layer<levels.length;layer++){
          const g=levels[layer],parent=((i%64)>>layer)+g.n*(i>>(6+layer));
          const radius=Math.hypot(levels[0].x[i]-g.x[parent],levels[0].y[i]-g.y[parent]);
          assert.ok(radius<=g.r[parent]+1e-13);
        }
      }
      for(const value of [-1,-.26,0,.03,.83,1]){
        w.apply({id:'param',key:'waterline',value});
        const r=w.read();
        assert.equal(r.lost,0);
        assert.equal(r.unguarded,0);
        assert.ok(r.excess<=1e-13);
      }
    }
  }
});

test('No fold is accepted at exact equality. Every site on the waterline is read directly.',()=>{
  const w=origin({start:'water',startShape:'even'});
  assert.equal(w.state.lens.levels[0].y[0],0);
  assert.equal(w.state.lens.block[0],1);
  assert.ok(w.read().representatives>3800);
  w.apply({id:'param',key:'waterline',value:.01});
  assert.equal(w.state.lens.block[0],16);
  assert.equal(w.read().lost,0);
  w.apply({id:'param',key:'foldSize',value:'1'});
  assert.equal(w.read().representatives,4096);
});

test('A prediction and its baseline are recorded before seeing the target, with the source still free to evolve',()=>{
  const t=origin({start:'water'}).seek(42);
  const replay=t.snapshot();
  const before=structuredClone(t.state.f);
  t.apply({id:'predict'});
  const control=structuredClone(t.state.forecast);
  const rows=()=>t.instrument.rows(t.state,t.params,'future').rows;
  const pending=rows();
  assert.equal(control.offered,1627);
  assert.equal(control.due,44);
  assert.equal(control.truth,null);
  assert.ok(pending.every(r=>r[6]===null&&r[15]===null&&r[17]===null));
  assert.deepEqual(t.state.f,before);
  assert.equal(t.read().missed,null);
  t.apply({id:'param',key:'waterline',value:.25});
  t.apply({id:'param',key:'look',value:12});
  t.seek(44);
  const r=t.state.forecast,data=rows();
  const fresh=new Trial(t.instrument,replay).seek(44);
  assert.deepEqual(fresh.state.f,t.state.f);
  assert.equal(r.level,0);
  assert.equal(r.look,2);
  for(const k of ['width','height','radius','spread','slow','fast','blind'])
    assert.deepEqual(control[k],r[k]);
  let trials=0,missed=0;
  data.forEach((row,k)=>{
    const [,target,x,y,level,,observed,n,spread,u,v,height,radius,prediction,,wrong,naive,guess]=row;
    const shift=fresh.state.f.w;
    const actual=Math.sin(fresh.state.f.phase[x+16+(y+16)*shift]);
    assert.equal(target,44);
    assert.equal(observed,actual);
    if(prediction!=null){
      assert.ok(n>=1&&n<=16);
      assert.ok(spread+2*DT*(v-u)<=Math.PI);
      assert.ok(Math.abs(height-level)>radius);
      assert.ok(Math.abs(actual-height)<=radius+1e-12);
      assert.equal(+!!(observed>level),prediction);
      assert.equal(wrong,0);trials++;
    }else assert.equal(wrong,null);
    assert.equal(guess,+((actual>level)!==(naive>level)));
    missed+=guess;
  });
  assert.equal(trials,t.read().issued);
  assert.equal(missed,1218);
  assert.equal(missed,t.read().blindMissed);
  assert.equal(t.read().missed,0);
  t.seek(74);
  assert.deepEqual(data,rows());
  const replayed=new Trial(t.instrument,t.snapshot());
  assert.deepEqual(replayed.state.forecast,r);
});

test('Outside inputs never repair a forecast. A touched tip withdraws only calls in its possible future.',()=>{
  const t=origin({start:'water',startShape:'even',look:6}).seek(42);
  t.apply({id:'predict'});
  assert.equal(t.read().issued,4096);
  t.seek(45);
  t.apply({id:'point',view:'future',x:.33,y:.4});
  assert.equal(t.read().withdrawn,49);
  const decisions=t.state.forecast.height.slice();
  t.seek(48);
  assert.deepEqual(decisions,t.state.forecast.height);
  assert.equal(t.read().missed,0);
  assert.ok(t.read().blindMissed>0);
  for(const r of t.instrument.rows(t.state,t.params,'future').rows){
    const affected=Math.max(Math.abs(r[2]-21),Math.abs(r[3]-25))<=3;
    assert.equal(r[14],+affected);
    assert.equal(r[15],affected?null:0);
    assert.equal(r[13],1);
  }
  const snapshot=t.snapshot();
  t.seek(41);
  assert.equal(t.read().issued,null);
  t.seek(48);
  assert.deepEqual(t.snapshot(),snapshot);
  assert.equal(t.read().withdrawn,49);
  t.seek(51);t.apply({id:'pulse'});
  assert.equal(t.read().withdrawn,49);
});

test('Vary angular cuts, roughness, gap, deadline, field growth, listener and links. Report empty coverage.',()=>{
  let calls=0,empty=0,withdrawn=0;
  let k=0;
  for(const startShape of ['even','vortex','scatter','tides'])for(const look of [1,2,3,8,16]){
    k++;
    const t=origin({start:'water',startShape,size:'192',look,fixed:k%6===0,
      strength:k%2===0?.05:3.5,spread:k%3===0?1.6:.4,waterline:[-.35,0,.1,.95][k%4]},k+73);
    t.seek(k%5===0?0:k);
    t.apply({id:'predict'});
    if(look===8)t.apply({id:'grow'});
    if(k%6===1)t.apply({id:'attach'});
    if(k%3===0)t.apply({id:'pulse'});
    t.seek(t.state.forecast.due);
    const r=t.read();
    assert.equal(r.missed,0);
    assert.equal(r.covered,(r.issued-r.withdrawn)*100/4096);
    calls+=r.issued-r.withdrawn;
    if(!r.issued)empty++;
    withdrawn+=r.withdrawn;
  }
  assert.ok(calls>1000&&empty>0&&withdrawn>0);
});
