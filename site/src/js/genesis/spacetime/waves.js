import {field,integrate,response,seedRow,DT} from '../world/field.js';
import {randomStream,clamp} from './shared.js';

export const W=85,H=53,N=W*H;
export const stride=.23, period=330;
const middle=Math.floor(H/2),origin=middle*W+11,receiver=middle*W+W-12;
const empty=()=>new Float64Array(N);
const row=i=>Math.floor(i/W);

// In a coherent field the r=8 aligned CLR root also makes a balanced
// fixed-K control. Both arms start here, before the imposed detuning.
function root() {
  let a=1,b=4;
  for(let i=0;i<55;i++){
    const m=(a+b)/2;
    if(response(m)>.25*m)a=m;
    else b=m;
  }
  return (a+b)/2;
}
export const referenceK=root();
const drag=Float64Array.from({length:N},(_,i)=>{
  const boundary=Math.min(i%W,W-1-i%W,row(i),H-1-row(i));
  return Math.exp(-.37*clamp(1-boundary/9)**2);
});
export function localK(f,i) {
  const right=i%W<W-1,left=i%W>0,up=i>=W,down=i<N-W;
  return (f.east[i]+f.south[i]+(left?f.east[i-1]:0)+(up?f.south[i-W]:0))/(right+left+up+down);
}
const makeArm=()=>({f:field(W,H,referenceK),q:empty(),last:empty(),lap:empty(),seen:empty()});

function tune(s,p) {
  const {drive,radius}=p;
  const cy=row(s.patch),cx=s.patch%W;
  for(let i=0;i<N;i++){
    const x=(i%W-cx)/radius,y=(row(i)-cy)/(radius*1.32);
    const envelope=clamp(1.8-1.8*(x*x+y*y));
    const detune=drive*envelope*s.pattern[i];
    s.live.f.speed[i]=s.fixed.f.speed[i]=detune;
  }
}

export function weightedLaplacian(f,q,out) {
  out.fill(0);
  for(let i=0;i<N;i++){
    if(i%W<W-1){
      const a=f.east[i]*(q[i+1]-q[i]);
      out[i]+=a;out[i+1]-=a;
    }
    if(i<N-W){
      const b=f.south[i]*(q[i+W]-q[i]);
      out[i]+=b;out[i+W]-=b;
    }
  }
}

function emit(s,p){
  s.age=0;
  for(const {f,q,seen,last,lap} of [s.live,s.fixed]){
    for(let i=0;i<N;i++){
      const a=i%W-s.source%W,b=row(i)-row(s.source);
      q[i]=clamp(1-(a*a+b*b)/25)**3;
      seen[i]=q[i]>=p.threshold?0:-1;
    }
    // Centered, zero initial velocity in each arm. The current K can differ.
    weightedLaplacian(f,q,lap);
    for(let i=0;i<N;i++)last[i]=q[i]+.5*stride**2*lap[i];
  }
}

export function initialWave(p,seed,carry) {
  const rand=randomStream(seed);
  const s={t:0,age:0,seed,source:origin,target:receiver,patch:(N-1)/2,
    live:makeArm(),fixed:makeArm(),pattern:empty(),incoming:!!carry};
  for(let i=0;i<N;i++) {
    s.pattern[i]=(i%2?1:-1)*(.85+.3*rand());
    s.live.f.phase[i]=p.drive===0?0:.005*(rand()-.5);
  }
  if(carry)seedRow(s.live.f,carry);
  s.fixed.f.phase.set(s.live.f.phase);
  tune(s,p);
  for(let i=0;i<p.prepare;i++){
    integrate(s.live.f);
    integrate(s.fixed.f,{fixed:true});
  }
  emit(s,p);
  return s;
}

function evolve(arm,fixed,age,threshold) {
  const {q,last,lap,seen,f}=arm;
  weightedLaplacian(f,q,lap);
  // Explicit centered wave equation on the current conductances.
  // stride*sqrt(8 K_max) < 2. Damping is confined to the outer apron.
  for(let i=0;i<N;i++){
    const v=drag[i]*(q[i]-last[i]);
    const next=q[i]+v+stride*stride*lap[i];
    if(seen[i]===-1&&Math.abs(next)>=threshold){
      const sign=Math.sign(next);
      seen[i]=stride*(age+clamp((sign*threshold-q[i])/(next-q[i])));
    }
    last[i]=next;
  }
  arm.last=q;arm.q=last;
  // Two nondimensional clocks. Wave time is faster than adaptation time.
  integrate(f,{fixed,dt:DT});
}

export function stepWave(s,p) {
  if(p.repeat&&s.age>=period)emit(s,p);
  evolve(s.live,false,s.age,p.threshold);
  evolve(s.fixed,true,s.age,p.threshold);
  s.age++;s.t++;
}
export function waveEvent(s,p,e) {
  if(e.id==='param'&&(e.key==='drive'||e.key==='radius'))tune(s,p);
  if(e.id==='ping')emit(s,p);
  if(e.id==='point'){
    const q=Math.round(e.x*(W-1))+W*Math.round(e.y*(H-1));
    if(p.tool==='source'){s.source=q;emit(s,p);}
    else if(p.tool==='patch'){s.patch=q;tune(s,p);}
    else s.target=q;
  }
}
export function readWave(s){
  const a=s.live.seen[s.target],b=s.fixed.seen[s.target];
  const delay=a<0||b<0?null:a-b;
  return {elapsed:s.age*stride,live:a<0?null:a,fixed:b<0?null:b,delay,
    distance:Math.hypot(s.target%W-s.source%W,row(s.target)-row(s.source)),
    center:localK(s.live.f,s.patch),
    pulse:s.live.q[s.target],control:s.fixed.q[s.target]};
}
export function waveRows(s){
  const rows=[];
  for(let i=0;i<N;i++)rows.push([i%W,row(i),s.live.f.phase[i],s.fixed.f.phase[i],
    localK(s.live.f,i),referenceK,s.live.q[i],s.fixed.q[i],
    s.live.seen[i]===-1?null:s.live.seen[i],s.fixed.seen[i]===-1?null:s.fixed.seen[i]]);
  return {columns:['x','y','live_phase','fixed_phase','live_K_mean','fixed_K','live_probe','fixed_probe',
    'live_arrival','fixed_arrival'],rows};
}
