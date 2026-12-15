import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import katex from 'katex';
import {Trial,defaults} from '../src/js/genesis/engine.js';
import {parseMath,mathOptions} from '../src/js/genesis/symbols.js';
import lab from '../src/js/genesis/mind/index.js';
import {N,garden,inputs,area,besselRatio,bond,lesson,observe,order} from '../src/js/genesis/mind/garden.js';
import {bells,readBells} from '../src/js/genesis/mind/bells.js';
import {packet,apply,combine,summarize,drift} from '../src/js/genesis/mind/fold.js';
import {difference} from '../src/js/genesis/mind/return.js';

const [organism,bellBank,twins,fold,replay]=lab;
await replay.prepare();
const close=(a,b,eps=1e-12)=>assert(Math.abs(a-b)<=eps,a+' and '+b+' differ');
const checkFinite=value=>{
  if(typeof value==='number')assert(Number.isFinite(value));
  else if(value && typeof value==='object')Object.values(value).forEach(checkFinite);
};
const act=(trial,id)=>trial.apply({id});
const param=(trial,key,value)=>trial.apply({id:'param',key,value});

test('All five instruments have usable notation, metadata and reproducible trials',()=>{
  for(const m of lab){
    assert(m.steps.length>=3);
    assert(m.views.length>=2);
    assert(m.science.challenge && m.science.limits && m.science.method);
    for(const [j,eq] of m.science.equations.entries()) {
      const {tex,lexicon}=parseMath(m.id,j,eq);
      const html=katex.renderToString(tex,mathOptions);
      assert.equal(Object.keys(lexicon).length,Object.keys(eq.terms).length);
      for(const name of Object.keys(lexicon))assert(html.includes('data-symbol="'+name+'"'));
    }
    for(const note of m.science.proofs) {
      assert.match(note.rev,/^[\da-f]{40}$/);
      assert(note.file.endsWith('.lean') && note.note.length>30);
    }
    for(const start of m.presets) {
      const t=new Trial(m,{initial:start.params,events:start.events||[]});
      const last=m.end??283;
      t.seek(last);
      checkFinite(t.state);
      const saved=structuredClone(t.state);
      const rows=m.rows(t.state,t.params);
      assert(rows.rows.length && rows.rows.every(row=>row.length===rows.columns.length));
      const readings=t.read();
      assert.deepEqual(Object.keys(readings),Object.keys(m.metrics));
      assert(m.probe(t.state,t.params).length>0);
      assert.deepEqual(t.state,saved);
      t.seek(0); t.seek(last);
      assert.deepEqual(t.state,saved);
      const replayed=new Trial(m,JSON.parse(JSON.stringify(t.snapshot())),{bytes:0});
      assert.deepEqual(replayed.state,saved);
      assert.deepEqual(replayed.read(),readings);
    }
  }
});

test('U(1) response matches independent series and active links remain bounded',()=>{
  for(let i=0;i<=100;i++){
    const k=i*.04;
    let a=1,b=k/2,I0=a,I1=b;
    for(let j=1;j<=32;j++){
      a*=k*k/(4*j*j); b*=k*k/(4*j*(j+1)); I0+=a; I1+=b;
    }
    close(besselRatio(k),I1/I0,1e-14);
    for(const c of [-1,-.3,0,.5,1])assert(bond(k,c,.06)>=0 && bond(k,c,.06)<=4);
  }
  assert(bond(.8,1,.06)>.8);
  assert(bond(.8,-1,.06)<.8);
  assert(bond(0,1,.06)>0);
});

test('Every exposed control, point and action produces finite, repeatable readings',()=>{
  for(const m of lab){
    for(const c of m.controls){
      const values=c.options?.map(([v])=>v)??(typeof c.value==='boolean'?[false,true]:[c.min,c.max]);
      for(const v of values) {
        const t=new Trial(m,{initial:{[c.id]:v}});
        for(const a of m.actions)act(t,a.id);
        if(m.point)for(const [view] of m.views)for(const x of [0,.5,1])t.apply({id:'point',x,y:1-x,view});
        t.seek(m.end??30);
        checkFinite(t.state); checkFinite(t.read());
        const snapshot=structuredClone(t.state);
        if(m.sound){
          const tones=m.sound(t.state,t.params);
          for(const {level,hz,pan} of tones){
            assert(level>=0&&level<=1&&hz>=60&&hz<=900&&Math.abs(pan)<=1);
          }
          assert.deepEqual(t.state,snapshot);
        }
        if(!c.options)assert.deepEqual(new Trial(m,t.snapshot()).state,snapshot);
      }
    }
  }
});

test('Opposite orders negate the lag area, matched clocks lose the signal',()=>{
  for(const angle of [0,5,45,90]){
    const xy=inputs('sr',angle);
    close(area(xy),.5*Math.sin(Math.PI*angle/180));
    close(area(inputs('rs',angle)),-area(xy));
    close(area(xy,.5,.5),0);
  }
});

test('A probe measures cloned siblings. A hold stays in the denominator.',()=>{
  const g=garden(56), p=defaults(organism);
  const fresh=structuredClone(g);
  assert.equal(observe(g,p).choice,0);
  assert.deepEqual(fresh,g);
  lesson(g,p,-1);
  const taught=structuredClone(g);
  const match=observe(g,p), reversal=observe(g,{...p,cue:'rs'});
  assert.equal(match.choice,-1);
  assert.equal(reversal.choice,0);
  assert.deepEqual(g,taught);
  assert.equal(observe(g,{...p,margin:Math.abs(match.score)}).choice,0);
  const t=new Trial(organism);
  act(t,'probe'); assert.equal(t.read().holds,1); assert.equal(t.read().probes,1);
  act(t,'left'); act(t,'quiet');
  const before=t.transfer();
  t.seek(470);
  const after=t.transfer();
  assert.deepEqual(before.left,after.left);assert.deepEqual(before.right,after.right);
  assert.notDeepEqual(before.ring,after.ring);
  assert.equal(t.read().lessons,1);
  act(t,'probe'); assert.equal(t.state.last.choice,-1);
  param(t,'cue','rs');act(t,'probe');assert.equal(t.state.last.choice,0);
  act(t,'right');act(t,'probe');assert.equal(t.state.last.choice,1);
  param(t,'cue','sr');act(t,'probe');assert.equal(t.state.last.choice,-1);
  assert.equal(t.read().lessons,2);
  assert.equal(t.read().probes,5);
  assert.equal(t.read().holds,2);
});

test('The featured garden sequence teaches, enters silence and then releases or holds',()=>{
  for(const frozen of [true,false]){
    const t=new Trial(organism,{initial:{frozen}});
    act(t,'left');
    for(const id of ['quiet','probe']){
      const beat=organism.beat(t.state,t.params);
      assert.equal(beat.action,id);
      act(t,beat.action);
    }
    assert.equal(t.state.tests,1);
    assert.equal(t.state.last.choice,frozen?0:-1);
    assert.equal(organism.beat(t.state,t.params).action,undefined);
  }
});

test('Frozen links block learning. A branch never rewrites its sibling.',()=>{
  const t=new Trial(organism,{initial:{frozen:true}});
  const before=t.transfer();
  act(t,'left');t.seek(130); act(t,'probe');
  const after=t.transfer();
  for(const k of ['ring','left','right'])assert.deepEqual(after[k],before[k]);
  assert.notDeepEqual(after.profile,before.profile);
  assert.equal(t.state.last.choice,0);
  const child=t.fork(),saved=structuredClone(t.state);
  param(child,'frozen',false);act(child,'left');act(child,'probe');
  assert.equal(child.state.last.choice,-1);
  assert.deepEqual(t.state,saved);
  const fresh=new Trial(organism,child.snapshot());
  assert.deepEqual(fresh.state,child.state);
});

test('One sample, reversed histories, causal swap, erasure and the matched null',()=>{
  const t=new Trial(twins);
  const decision=()=>[t.state.a.read.choice,t.state.b.read.choice];
  assert.deepEqual(decision(),[-1,1]);
  const a=t.state.a.g,b=t.state.b.g;
  assert.notEqual(a.theta,b.theta);
  assert.notEqual(a.right,b.right);
  const phases=structuredClone([a.theta,b.theta]);
  act(t,'exchange');
  assert.deepEqual(decision(),[1,-1]);
  assert.deepEqual([a.theta,b.theta],phases);
  act(t,'erase');assert.deepEqual(decision(),[1,0]);
  assert.equal(t.state.b.g.lessons,0);
  const twin=new Trial(twins,{initial:{twin:'matched'}});
  twin.seek(240);act(twin,'probe');
  assert.deepEqual(twin.state.a,twin.state.b);
  assert.equal(twin.read().contrast,0);assert.equal(twin.read().rescue,0);
  const cut=new Trial(twins,{initial:{twin:'static'}});
  assert.equal(cut.state.b.read.choice,0);
  assert.equal(cut.read().rescue,1);
  param(cut,'radius',.6);assert.equal(cut.read().rescue,0);
  const mean=new Trial(twins,{initial:{twin:'mean'}});
  const initial=mean.read();
  param(mean,'cue','rs');
  assert.equal(initial.second,mean.read().second);
  assert.notEqual(initial.first,mean.read().first);
});

test('Probe choice uses the earlier survey. Current outcomes are measured on fresh copies.',()=>{
  const t=new Trial(twins);
  const {bank}=t.state;
  const best=bank.reduce((v,z)=>Math.abs(v.a-v.b)>=Math.abs(z.a-z.b)?v:z);
  assert.equal(t.read().cost,14*4*34);
  t.seek(200);
  const before=structuredClone([t.state.a.g,t.state.b.g]);
  act(t,'best');
  assert.equal(t.read().sample,200);
  assert.equal(t.read().angle,best.angle);
  assert.equal(t.read().cost,15*4*34);
  assert.deepEqual([t.state.a.g,t.state.b.g],before);
  assert.notEqual(t.read().contrast,Math.abs(best.a-best.b));
  t.apply({id:'point',view:'map',x:.5,y:.6});
  assert.equal(t.read().angle,0);
  act(t,'probe');
  assert.equal(t.read().angle,90);
  act(t,'exchange');assert.equal(t.state.surveyTime,200);
});

test('Phase bank agrees with a stepped complex recurrence at both slow-band landmarks',()=>{
  for(const gap of [0,1,13,65,129,162])for(const angle of [0,35,90]){
    const p={...defaults(bellBank),gap,angle};
    const now=8, [u,v]=inputs('sr',angle);
    for(const [b,row] of bells(p,now).entries()){
      const rate=3**(-b),x=Math.exp(-rate)*Math.cos(3*Math.PI*rate/4),
        y=Math.exp(-rate)*Math.sin(3*Math.PI*rate/4);
      for(let ax=0;ax<2;ax++) {
        let re=u[ax],im=0;
        for(let t=0;t<gap+now;t++) {
          if(t===gap)re+=v[ax];
          [re,im]=[x*re-y*im,y*re+x*im];
        }
        close(re,ax?row.re2:row.re);close(im,ax?row.im2:row.im);
      }
    }
    const read=readBells({body:garden(3),age:0},p);
    if(!gap||!angle)close(read.gap,0);
    if(gap===65)assert(read.slow>.24);
    if(gap===129)assert(read.slow<-.24);
  }
  const t=new Trial(bellBank);
  const initial=t.read();
  param(t,'rotate',false);assert.equal(t.read().slow,1);
  assert(t.read().gap>0);
  act(t,'long'); assert(t.read().echo<initial.echo);
  assert.equal(t.read().age,64);act(t,'strike');assert.equal(t.read().age,0);
  const tones=()=>bellBank.sound(t.state,t.params);
  const strike=tones();
  assert.deepEqual(strike.map(v=>v.hz),[660,550,440,330,220,110]);
  act(t,'short');
  for(const [b,voice] of tones().entries())close(voice.level/strike[b].level,Math.exp(-8/3**b));
});

test('Affine groups compose, order matters and a complete reflected wake agrees',()=>{
  const a=packet('xy',.65),b=packet('yz',.44),c=packet('zx',-.71),x=[.23,-.45,.6];
  const sequential=apply(c,apply(b,apply(a,x)));
  for(const group of [combine(a,combine(b,c)),combine(combine(a,b),c)]){
    apply(group,x).forEach((v,i)=>close(v,sequential[i]));
  }
  for(const frame of ['native','mirror'])for(const angle of [0,25,90,130,180])for(const size of [1,2,4]){
    const calc=summarize({frame,angle},false,size);
    close(calc.residual,0,1e-14);
    close(calc.orderGap,Math.SQRT2*Math.abs(Math.sin(Math.PI*angle/180)));
  }
  const f=new Trial(fold);
  act(f,'fold');act(f,'fold');assert.equal(f.read().packets,1);
  act(f,'eight');
  close(drift(f.state).phase,0);close(drift(f.state).link,0);
  param(f,'frame','partial');assert(f.read().residual>1 && f.read().phase>1);
  param(f,'frame','mirror');close(f.read().residual,0);
  param(f,'codec','byte');assert(f.read().link>0);act(f,'eight');
  assert(f.read().phase>1e-6);
});

test('Carried phases never create a lesson. Carried garden contacts survive all four models.',()=>{
  const profile=Array.from({length:N},(_,i)=>Math.sin(i*.33));
  const t=new Trial(organism,{carry:{family:'pulse',profile,order:.4}});
  t.transfer().profile.forEach((v,i)=>close(v,profile[i]));
  close(t.read().coherence,order(t.state.body));
  act(t,'probe');assert.equal(t.state.last.choice,0);
  act(t,'right');act(t,'probe');
  const saved=t.transfer();
  assert(JSON.stringify(saved).length<4096);
  const b=new Trial(bellBank,{carry:saved});
  const f=new Trial(fold,{carry:b.transfer()});
  const next=new Trial(organism,{carry:f.transfer()});
  assert.equal(next.read().lessons,1);
  assert.deepEqual(next.transfer().right,saved.right);
  act(next,'probe');assert.equal(next.state.last.choice,1);
  const h=new Trial(twins,{carry:next.transfer()});
  assert.equal(h.transfer().lessons,3);
  h.apply({id:'point',x:.88,y:.5});
  assert.deepEqual(h.transfer().left,h.state.b.g.left);
});

test('Source hashes, positive and null outcomes, all D8 windows and switch costs',async()=>{
  const path=new URL('../public/data/genesis/mind.json',import.meta.url);
  const bytes=await readFile(path);
  const expected=(await readFile(new URL('mind.json.sha256',path),'utf8')).split(' ')[0];
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected);
  const archive=JSON.parse(bytes);
  for(const v of Object.values(archive.provenance)){
    assert.match(v.sha256,/^[\da-f]{64}$/);
    assert.match(v.rev,/^[\da-f]{40}$/);
  }
  assert.equal(archive.DO17.writer,'HONEST NULL');
  assert.deepEqual(archive.DO17.pairs['8'].decoded.living.held,[7,15]);
  assert.equal(archive.C1.intact,archive.C1.matchedStaticWithoutGeometryFingerprint);
  assert.equal(archive.ZeroNN.passed,5);
  assert.equal(archive.FoldCore.variants.live.agreement,80);
  assert.equal(archive.FoldCore.correctAtWake,71);
  const t=new Trial(replay);
  t.seek(23);
  assert.equal(t.read().all,-18);
  assert.equal(t.read().gap,39.5);
  assert.equal(t.read().delay,207/64);
  assert.equal(t.read().baseDelay,266/64);
  assert.equal(difference('away','filter')[24],-49.25);
  const rows=replay.rows(t.state,t.params).rows;
  assert.equal(rows.length,168);
  const net=[0,0];
  for(const [,i,c,k,b,h] of rows) {
    assert(i>0&&i<=24);
    for(const n of [c,k,b,h])assert(Number.isInteger(n)&&n>=0&&n<=64);
    net[0]+=c-.25*k; net[1]+=b-.25*h;
  }
  assert.deepEqual(net,[8985.5,9003.5]);
  for(const [,a] of Object.entries(archive.D8.windows)){
    assert.equal(Object.keys(a).length,12);
    for(const v of Object.values(a)){
      assert.equal(v.correct.length,24); assert.equal(v.switches.length,24);
    }
  }
});
