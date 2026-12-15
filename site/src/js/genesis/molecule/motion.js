import {besselRatio,relax} from '../matter/physics.js';
import {integrals} from './gaussian.js';
import {distances,electronicSolver,pairs} from './electronic.js';

export const DT=.03, SUBSTEPS=4, TICKS=600;
export const LIMIT=TICKS*SUBSTEPS*DT, RADIUS=6.6;
export const MIN_GAP=.01, MIN_PAIR=.75, MAX_PAIR=13;

export function makeModel(input) {
  const {terms,kcalPerHartree:kcal,acceleration,masses}=input;
  const single=integrals(terms,1);
  const atom=single.evaluate([])[single.slot.h(0,0)];
  const solve=electronicSolver(terms), dimer=electronicSolver(terms,2);
  const pair=r=>dimer([0,0,r,0]);
  // Isolated dimer reference and starting separation from the same Hamiltonian.
  let a=1,b=1.8;
  for(let k=0;k<46;k++) {
    const r=(a+b)/2;
    if(pair(r).force[2]>0) a=r;
    else b=r;
  }
  const bond=(a+b)/2;
  const zero=pair(bond).E+atom;
  return {terms,kcal,acceleration,masses,solve,pair,bond,zero,atom};
}

export function kinetic(s) {
  let v=0;
  for(let i=0;i<3;i++) v+=s.mass[i]*(s.v[2*i]**2+s.v[2*i+1]**2);
  return .5*v/s.factor;
}
export const potential=s=>(s.f.E-s.zero)*s.kcal;
export const angular=s=>s.mass.reduce((l,m,i)=>
  l+m*(s.x[2*i]*s.v[2*i+1]-s.x[2*i+1]*s.v[2*i]),0);

function steady(c) {
  if(c<=2/3) return 0;
  let a=0,b=3;
  for(let j=0;j<40;j++) {
    const m=(a+b)/2;
    if(c*besselRatio(m)>m/3) a=m;
    else b=m;
  }
  return (a+b)/2;
}

function record(s) {
  s.history.push({time:s.time,x:[...s.x],V:potential(s),T:kinetic(s),gap:s.f.gap,
    c:s.f.alignment,K:[...s.K],drift:s.drift});
}

// Both instruments use the same preparation, Verlet splitting and exit test.
// An alternative electronic solver supplies its own force at every geometry.
export function launchState(model,p) {
  const {masses,kcal,zero,acceleration}=model;
  const factor=acceleration/kcal, h=masses.H, m=masses[p.isotope], M=2*h+m;
  const a=p.orientation*Math.PI/180,phase=p.phase*Math.PI/180;
  const co=Math.cos(a),si=Math.sin(a);
  const X=Math.sqrt(RADIUS**2-p.impact**2),Y=p.impact;
  const geometry=r=>[-m/M*X-r*co/2,-m/M*Y-r*si/2,-m/M*X+r*co/2,-m/M*Y+r*si/2,
    2*h/M*X,2*h/M*Y];
  let r=model.bond, solves=1;
  let f=model.solve(geometry(r));
  const added=p.vibration*Math.sin(phase)**2;
  if(added>1e-12) {
    // Keep the projectile and target centre of mass fixed. Set the potential
    // part of vibration by direct three-centre energies at this orientation.
    const aim=f.E+added/kcal;
    let lo=r,hi=Math.sin(phase)>0?2.4:.80;
    for(let j=0;j<42;j++) {
      const mid=(lo+hi)/2;
      if(model.solve(geometry(mid)).E>aim) hi=mid;
      else lo=mid;
    }
    r=(lo+hi)/2;
    f=model.solve(geometry(r));
    solves+=43;
  }
  const speed=Math.sqrt(2*factor*p.incident/(2*h*m/M));
  const stretch=Math.sqrt(2*factor*p.vibration/(.5*h))*Math.cos(phase);
  const ux=stretch*co/2,uy=stretch*si/2;
  const v=[m/M*speed-ux,-uy,m/M*speed+ux,uy,-2*h/M*speed,0];
  const s={x:geometry(r),v,mass:[h,h,m],factor,kcal,zero,f,solves,time:0,steps:0,tick:0,
    drift:0,angularDrift:0,closest:Math.min(...f.r),
    exit:null,partner:null,angle:null,binding:null,tried:null,probe:null,history:[]};
  s.total=potential(s)+kinetic(s);
  s.L=angular(s);
  return s;
}

export function launch(model,p) {
  const s=launchState(model,p);
  s.K=s.f.alignment.map(steady);
  s.minGap=s.f.gap;
  record(s);
  return s;
}

// A candidate geometry must pass all gates before its force enters even
// the second half-kick. Keep the last valid state on a failed step.
export function outside(x) {
  const r2=distances(x);
  if(Math.min(...r2)<MIN_PAIR**2) return 'close';
  if(Math.max(...r2)>MAX_PAIR**2) return 'range';
  return null;
}
export function check(model,x) {
  const reason=outside(x);
  if(reason) return {reason};
  const f=model.solve(x);
  if(!f || !(f.residual<1e-9) || !(Math.abs(f.count-3)<1e-8)) return {reason:'solve'};
  if(f.gap<MIN_GAP) return {reason:'gap',gap:f.gap};
  return {f};
}

function detector(model,s) {
  const {x,v,mass, f:{r}}=s;
  // A short pair alone gives no verdict. The other nucleus must lie clear
  // of both centres and move away from their centre of mass. The isolated
  // two-body energy includes tangential motion and must lie below 2 H.
  if(Math.max(...r)<RADIUS) return;
  const index=r.indexOf(Math.min(...r));
  if(r.some((d,i)=>i!==index && d<5)) return;
  const [i,j]=pairs[index], k=3-i-j, M=mass[i]+mass[j];
  const relative=(q,d)=>q[2*k+d]-(mass[i]*q[2*i+d]+mass[j]*q[2*j+d])/M;
  const X=relative(x,0),Y=relative(x,1),vx=relative(v,0),vy=relative(v,1);
  if(X*X+Y*Y<RADIUS**2 || X*vx+Y*vy<=0) return;
  const v2=(v[i*2]-v[j*2])**2+(v[i*2+1]-v[j*2+1])**2;
  const internal=.5*(mass[i]*mass[j]/M)*v2/s.factor;
  const binding=(2*model.atom-model.pair(r[index]).E)*s.kcal-internal;
  if(!(binding>0)) return;
  s.exit=index===0?'return':'exchange';
  s.partner=index;
  s.binding=binding;
  s.angle=Math.atan2(vy,-vx)*180/Math.PI;
}

export function propose(model,s,dt) {
  const half=.5*dt*model.acceleration;
  const v=s.v.map((u,i)=>u+half*s.f.force[i]/s.mass[i>>1]);
  const x=s.x.map((q,i)=>q+dt*v[i]);
  return {x,v,half};
}

export function finishStep(model,s,dt,{x,v,half},f) {
  for(let i=0;i<v.length;i++) v[i]+=half*f.force[i]/s.mass[i>>1];
  s.x=x;s.v=v;s.f=f;
  s.time=++s.steps*dt;
  s.drift=Math.max(s.drift,Math.abs(potential(s)+kinetic(s)-s.total));
  s.angularDrift=Math.max(s.angularDrift,Math.abs(angular(s)-s.L));
  s.closest=Math.min(s.closest,...f.r);
  detector(model,s);
}

export function advance(model,s,p,dt) {
  if(s.exit) return;
  const next=propose(model,s,dt),{x}=next;
  const {f,reason,gap}=check(model,x);
  if(reason!=='range' && reason!=='close') s.solves++;
  if(reason) {
    s.exit=reason;
    s.tried={x,time:s.time+dt,gap:gap??null};
    if(gap!=null)s.minGap=Math.min(s.minGap,gap);
    return;
  }
  if(!p.frozen) for(let i=0;i<3;i++) {
    const c=.5*(s.f.alignment[i]+f.alignment[i]);
    // The explicit seed escapes the absorbing K=0 equilibrium only above
    // the U(1) threshold. No link enters a geometric or electronic update.
    s.K[i]=relax(c,c>2/3?Math.max(.02,s.K[i]):s.K[i],dt*p.response,1);
  }
  s.minGap=Math.min(s.minGap,f.gap);
  finishStep(model,s,dt,next,f);
}

export function tick(model,s,p) {
  if(s.exit)return;
  const refine=p.fine?2:1;
  for(let i=0;i<SUBSTEPS*refine && !s.exit;i++) advance(model,s,p,DT/refine);
  if(++s.tick===TICKS && !s.exit) s.exit='timeout';
  record(s);
}
