// EXP-LP-092 D2 on a periodic cube. Every spin stays in the plane of e₁,e₂,
// including interventions. This is an invariant great circle for the S³ RHS.
import {exactResponse} from '../world/field.js';
import {spinResponse, scaleData} from '../scale/recovery.js';

export const L=32, dt=.02, end=600;
const eta=.5, tau=2*Math.PI;
const vector=n=>new Float64Array(n);
const norm=(x,y)=>Math.sqrt(x*x+y*y);
const response=group=>group==='U1'?exactResponse:spinResponse;

// A perturbed cube evaluates about 200,000 Bessel ratios per tick. Interpolate
// the same convergent series through four consecutive knots for that path.
// D2 runs use the series directly. The table is independent of the trial.
const tables=new Map(), bins=4096;
export function interpolant(group) {
  if(tables.has(group))return tables.get(group);
  const exact=response(group);
  const v=Float64Array.from({length:3*bins+4},(_,j)=>exact((j-1)/bins));
  const evaluate=k=>{
    if(k<0||k>3)return exact(k);
    const u=k*bins,i=Math.floor(u),t=u-i;
    const l=v[i],a=v[i+1],b=v[i+2],r=v[i+3];
    return a+t*((b-a)+(t-1)*.5*((b-2*a+l)+(t+1)*(r-3*b+3*a-l)/3));
  };
  tables.set(group,evaluate);
  return evaluate;
}

function equilibrium(group) {
  const R=response(group);
  let lo=0,hi=3;
  for(let i=0;i<60;i++) {
    const k=(lo+hi)*.5;
    if(R(k)>k/3)lo=k;else hi=k;
  }
  return (lo+hi)*.5;
}

// Translations along y and z are exact symmetries of a plane wave. Keep one
// copy of each identical row (including both transverse link strengths).
// A spatially local intervention first lifts ALL three fields to their full
// cubes. No fold is ever reconstructed from the fine field during a step.
function field(n,count,coarse) {
  const g={n,x:vector(count),y:vector(count),k:vector(3*count)};
  if(coarse){g.inside=vector(count);g.r=vector(count);}
  return g;
}
export function index(g,x,y,z) {
  return g.n===g.x.length?x:x+g.n*(y+g.n*z);
}
export function expand(g) {
  if(g.n!==g.x.length)return;
  for(const key of ['x','y','k','inside','r']){
    const row=g[key];
    if(!row)continue;
    const all=vector(row.length*g.n*g.n);
    for(let i=0;i<all.length;i+=row.length)all.set(row,i);
    g[key]=all;
  }
}
function prepareWave(p,carry,k) {
  const g=field(L,L,false);
  for(let i=0;i<L;i++) {
    const a=carry?Math.PI*carry.profile[i]:p.amplitude*Math.cos(tau*p.mode*(i+.5)/L);
    g.x[i]=Math.cos(a);g.y[i]=Math.sin(a);
  }
  g.k.fill(k);
  return g;
}

// Restrict the fine solution solely for scoring, except at initialization
// and the explicit 'Refold' intervention. Only these two also copy bonds.
function restrict(g,b,copyLinks) {
  const n=L/b, plane=g.x.length===L, N=plane?n:n**3;
  const out=copyLinks?field(n,N,true):{n,x:vector(N),y:vector(N),r:vector(N)};
  const d=plane?1:b, samples=b*d*d;
  for(let a=0;a<N;a++){
    const x0=(a%n)*b,y0=(Math.floor(a/n)%n)*b,z0=Math.floor(a/(n*n))*b;
    let x=0,y=0,internal=0;
    for(let z=0;z<d;z++)for(let j=0;j<d;j++)for(let i=0;i<b;i++){
      const site=index(g,x0+i,y0+j,z0+z);
      x+=g.x[site];y+=g.y[site];
      if(copyLinks){
        const e=3*site;
        if(i===b-1)out.k[3*a]+=g.k[e];else internal+=g.k[e];
        if(plane){
          // Each transverse bond repeats b times, b−1 internal and one face.
          internal+=(g.k[e+1]+g.k[e+2])*(b-1)/b;
          out.k[3*a+1]+=g.k[e+1];out.k[3*a+2]+=g.k[e+2];
        }else{
          if(j===b-1)out.k[3*a+1]+=g.k[e+1];else internal+=g.k[e+1];
          if(z===b-1)out.k[3*a+2]+=g.k[e+2];else internal+=g.k[e+2];
        }
      }
    }
    if(copyLinks){
      out.k[3*a]/=d*d;
      out.k[3*a+1]/=b*d;out.k[3*a+2]/=b*d;
      out.inside[a]=internal/(3*(b-1)*d*d);
    }
    x/=samples;y/=samples;
    const r=norm(x,y);
    out.r[a]=Math.min(1,r);
    out.x[a]=r>1e-15?x/r:1;out.y[a]=r>1e-15?y/r:0;
  }
  return out;
}

// A single centre-to-centre path. The two half-interiors in the experiment
// correspond to their harmonic-mean stiffness in the equal-interior formula.
export function conductance(k,a,b,side) {
  if(Math.min(k,a,b)<=1e-14)return 0;
  return 1/(1/k+(side-1)*.5*(1/a+1/b));
}

// Midpoint work arrays are fully overwritten on each use. Keep them out of
// portable states and checkpoints. A fork or rewind gets independent buffers.
const scratch=new WeakMap();
function work(g) {
  const count=g.x.length,n=g.n;
  let w=scratch.get(g);
  if(w?.dx.length===count)return w;
  const next=new Uint32Array(3*count);
  for(let i=0;i<count;i++){
    let stride=1;
    for(let d=0;d<3;d++,stride*=n){
      next[i*3+d]=stride>=count?i:
        i+stride*(Math.floor(i/stride)%n===n-1?1-n:1);
    }
  }
  w={next,dx:vector(count),dy:vector(count),mid:field(n,count,!!g.inside)};
  scratch.set(g,w);return w;
}

// Simultaneously integrate all rotors and living bonds, renormalizing both
// the half step and final step as in the LP-092 projected-vector RK2 solver.
function advance(g,b,series,R,live) {
  const {mid,dx,dy,next}=work(g);
  const count=g.x.length;
  for(let stage=0;stage<2;stage++){
    const q=stage?mid:g, out=stage?g:mid, h=stage?dt:dt/2;
    dx.fill(0);dy.fill(0);
    for(let i=0;i<count;i++){
      const xi=q.x[i],yi=q.y[i];
      if(series) {
        const ki=q.inside[i];
        out.inside[i]=live?Math.max(0,g.inside[i]+h*eta*(g.r[i]**2*R(ki)-ki/3)):ki;
      }
      for(let e=i*3;e<i*3+3;e++){
        const j=next[e],k=q.k[e];
        const G=series?conductance(k,q.inside[i],q.inside[j],b):k;
        const weight=G/b;
        dx[i]+=weight*q.x[j];dy[i]+=weight*q.y[j];
        dx[j]+=weight*xi;dy[j]+=weight*yi;
        if(!live){out.k[e]=k;continue;}
        let c=xi*q.x[j]+yi*q.y[j];
        if(b>1) {
          c=Math.max(-1,Math.min(1,c));
          if(series)c=Math.cos((k>0?G/k:0)*Math.acos(c));
          c*=g.r[i]*g.r[j];
        }
        out.k[e]=Math.max(0,g.k[e]+h*eta*(c*R(k)-k/3));
      }
    }
    for(let i=0;i<count;i++){
      const dot=q.x[i]*dx[i]+q.y[i]*dy[i];
      const x=g.x[i]+h*(dx[i]-dot*q.x[i]),y=g.y[i]+h*(dy[i]-dot*q.y[i]);
      const r=norm(x,y);
      out.x[i]=x/r;out.y[i]=y/r;
    }
  }
}

function amplitude(g,m) {
  let a=0,w=0;
  for(let i=0;i<g.n;i++) {
    const c=Math.cos(tau*m*(i+.5)/g.n);
    a+=c*Math.atan2(g.y[i],g.x[i]);w+=c*c;
  }
  return a/w;
}
function rate(a,t) {
  return t>0&&a>1e-12?-Math.log(a)/t:null;
}
export const phase=(g,i)=>Math.atan2(g.y[i],g.x[i]);
export const angle=(g,h,i)=>Math.atan2(g.y[i]*h.x[i]-g.x[i]*h.y[i],g.x[i]*h.x[i]+g.y[i]*h.y[i]);
// Anchor the angle display at launch and after each physical intervention.
// A decaying pulse must not keep its apparent height through autoscaling.
// If the support can straddle the angle cut, show the entire wrapped range.
function rangeOf(g) {
  let min=1;
  for(const re of g.x)min=Math.min(min,re);
  return min<0?Math.PI:Math.max(.02,Math.acos(min));
}
export function focus(s,p) {
  const b=s.b,x=Math.floor(s.x/b),y=Math.floor(s.y/b),z=Math.floor(p.layer/b);
  return {x,y,z,a:index(s.ref,x,y,z)};
}

function score(s,p) {
  const {fine,rigid,series,tick,b}=s;
  const ref=s.ref=restrict(fine,b,false);
  const n=ref.x.length;
  let stiff=0,soft=0,hidden=0,stiffCost=0,softCost=0,undefinedMeans=0;
  for(let i=0;i<n;i++){
    const r=ref.r[i];
    hidden+=2*(1-r);
    if(r<=1e-15)undefinedMeans++;
    stiff+=angle(rigid,ref,i)**2;soft+=angle(series,ref,i)**2;
    stiffCost+=r*((rigid.x[i]-ref.x[i])**2+(rigid.y[i]-ref.y[i])**2);
    softCost+=r*((series.x[i]-ref.x[i])**2+(series.y[i]-ref.y[i])**2);
  }
  // A single bad compressed entry represents an entire plane of blocks.
  undefinedMeans*=ref.n**3/n;
  const rms=x=>Math.sqrt(x/n),time=tick*dt;
  const fit=!s.mixed&&!s.alias;
  const fineFraction=fit?amplitude(fine,p.mode)/s.f0:null;
  const rigidFraction=fit?amplitude(rigid,p.mode)/s.c0:null;
  const seriesFraction=fit?amplitude(series,p.mode)/s.c0:null;
  const fineRate=rate(fineFraction,time);
  const ratio=v=>fineRate>1e-12&&v>1e-12?rate(v,time)/fineRate:null;
  const rigidRatio=ratio(rigidFraction),seriesRatio=ratio(seriesFraction);
  if(s.archive&&tick===s.archive.tick&&fit){
    s.check=Math.max(Math.abs(rigidRatio-s.archive.rigid),Math.abs(seriesRatio-s.archive.series));
  }
  s.out={
    rigidGap:undefinedMeans?null:rms(stiff),seriesGap:undefinedMeans?null:rms(soft),
    unresolved:rms(hidden),rigidLoss:rms(hidden+stiffCost),seriesLoss:rms(hidden+softCost),
    fineFraction,rigidFraction,seriesFraction,fineRate,rigidRatio,seriesRatio,
    rigidLinear:fit?b*s.factor:null,seriesLinear:fit?s.factor:null,
    d2:s.check,undefinedMeans,time
  };
  s.trace[tick]=[fineFraction,rigidFraction,seriesFraction,s.out.unresolved,s.out.rigidLoss,s.out.seriesLoss];
}

export function init(p,seed,carry) {
  const b=+p.block,k=equilibrium(p.group),m=+p.mode;
  const fine=prepareWave(p,carry,k);
  const series=restrict(fine,b,true),rigid=structuredClone(series);
  const alias=m*2>=series.n;
  const u=Math.PI*m/L;
  const row=!carry&&!p.frozen&&m===1&&p.amplitude===.12&&
    scaleData?.waves.find(r=>r.group===p.group&&r.b===b&&r.L===L);
  const linearRate=4*k*Math.sin(Math.PI/L)**2;
  const archive=row?{tick:Math.round(.5/(dt*linearRate)),
    rates:[row.lam_fine_meas,row.lam_rigid,row.lam_kirchhoff],
    rigid:row.ratio_rigid_over_fine,series:row.ratio_kirchhoff_over_fine}:null;
  const s={b,tick:0,fine,series,rigid,x:9,y:14,trace:[],jumps:[],mixed:!!carry,
    extent:carry?rangeOf(fine):p.amplitude,alias,archive,check:null,k0:k,f0:amplitude(fine,m),
    c0:alias?null:amplitude(series,m),factor:(Math.sin(b*u)/(b*Math.sin(u)))**2};
  score(s,p);
  return s;
}
export function step(s,p) {
  const R=s.fine.x.length===L?response(p.group):interpolant(p.group), live=!p.frozen;
  advance(s.fine,1,false,R,live);
  advance(s.rigid,s.b,false,R,live);
  advance(s.series,s.b,true,R,live);
  s.tick++;
  score(s,p);
}

function turn(g,x,y,z,b,theta) {
  expand(g);
  const c=Math.cos(theta),d=Math.sin(theta);
  for(let k=0;k<b;k++)for(let j=0;j<b;j++)for(let i=0;i<b;i++){
    const a=index(g,x*b+i,y*b+j,z*b+k);
    const re=g.x[a]*c-g.y[a]*d,im=g.x[a]*d+g.y[a]*c,r=norm(re,im);
    g.x[a]=re/r;g.y[a]=im/r;
  }
}
export function event(s,p,e) {
  if(e.id==='point'){
    s.x=Math.min(L-1,Math.floor(e.x*L));s.y=Math.min(L-1,Math.floor(e.y*L));
    return;
  }
  if(e.id==='turn'||e.id==='patch'){
    // All supported block widths divide eight. The same physical 8³
    // disturbance is therefore exactly expressible at every resolution.
    const width=e.id==='patch'?8:s.b;
    const x=Math.floor(s.x/width),y=Math.floor(s.y/width),z=Math.floor(p.layer/width);
    turn(s.fine,x,y,z,width,p.turn);
    turn(s.rigid,x,y,z,width/s.b,p.turn);
    turn(s.series,x,y,z,width/s.b,p.turn);
    s.extent=Math.max(s.extent,rangeOf(s.fine),rangeOf(s.rigid),rangeOf(s.series));
  }else if(e.id==='refold'){
    s.series=restrict(s.fine,s.b,true);
    s.rigid=structuredClone(s.series);
  }else return;
  s.jumps.push([s.tick,e.id]);
  s.mixed=true;s.check=null;s.archive=null;
  score(s,p);
}

export function measure(s,p) {
  const {a}=focus(s,p);
  const j=index(s.fine,s.x,s.y,p.layer);
  return {...s.out,order:s.ref.r[a],fineK:s.fine.k[3*j],inside:s.series.inside[a],
    face:s.series.k[3*a],coarse:s.series.n**3};
}
export function contact(s,p) {
  let re=0,im=0;
  const profile=Array.from({length:L},(_,x)=>{
    const i=index(s.fine,x,s.y,p.layer);
    re+=s.fine.x[i];im+=s.fine.y[i];
    return phase(s.fine,i)/Math.PI;
  });
  return {family:'pulse',profile,order:Math.min(1,norm(re,im)/L)};
}
export function rows(s) {
  const {n}=s.ref;
  const rows=[];
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const a=index(s.ref,x,y,z);
    const defined=s.ref.r[a]>1e-15;
    rows.push([x,y,z,s.ref.r[a],defined?phase(s.ref,a):null,
      phase(s.rigid,a),phase(s.series,a),defined?angle(s.rigid,s.ref,a):null,
      defined?angle(s.series,s.ref,a):null,s.series.inside[a],
      ...s.series.k.subarray(3*a,3*a+3),...s.rigid.k.subarray(3*a,3*a+3)]);
  }
  return {columns:['x','y','z','fine_R','fine_mean_rad','rigid_rad','series_rad',
    'rigid_gap_rad','series_gap_rad','series_inside_K','series_Kx','series_Ky','series_Kz',
    'rigid_Kx','rigid_Ky','rigid_Kz'],rows};
}
