import {besselRatio, relax} from '../matter/physics.js';

// Every launch starts at the same Jacobi distance. Translation and vibration
// are mass-orthogonal. Phase sets their initial internal potential/kinetic
// split on the anharmonic surface, not a claim of quantum state preparation.
export const STEP = .01, PER_TICK = 12, TICKS = 600;
export const WINDOW = STEP * PER_TICK * TICKS;

function equilibrium(c) {
  if (c<=2/3) return 0;
  let lo=0, hi=3;
  for (let j=0;j<44;j++) {
    const m=(lo+hi)/2;
    if (c*besselRatio(m)>m/3) lo=m;
    else hi=m;
  }
  return (lo+hi)/2;
}

function vibrate(surface, energy, phase) {
  const {equilibrium:r, launch:R, knots, shortIndex} = surface.data;
  const dV = energy * Math.sin(phase)**2;
  if (dV < 1e-14) return r;
  const target = surface.field(r,R-r/2).V + dV;
  let lo=r, hi=Math.sin(phase)>0 ? knots[shortIndex] : knots[0];
  for (let j=0;j<46;j++) {
    const a=(lo+hi)/2;
    if (surface.field(a,R-a/2).V>target) hi=a;
    else lo=a;
  }
  return (lo+hi)/2;
}

export function kinetic(s) {
  const [v0,v1,v2]=s.v;
  return (s.h*(v0*v0+v1*v1)+s.d*v2*v2)/(2*s.factor);
}
export function separation(s) {
  const [x,y,z]=s.x;
  return [y-x,z-y];
}
export function record(s) {
  const {V,c1,c2}=s.f;
  s.history.push({time:s.time,x:[...s.x],V,T:kinetic(s),K1:s.K1,K2:s.K2,c1,c2});
}
export function launch(surface, p) {
  const {launch:R,masses,kineticFactor:factor}=surface.data;
  const h=masses.H, d=masses[p.isotope], M=2*h+d;
  const closing=Math.sqrt(2*p.incident*factor/(2*h*d/M));
  const phase=p.phase*Math.PI/180;
  const internal=Math.sqrt(2*p.vibration*factor/(h/2))*Math.cos(phase);
  const gap=vibrate(surface,p.vibration,phase);
  const x=[-d*R/M-gap/2,-d*R/M+gap/2,2*h*R/M];
  const v=[d*closing/M-internal/2,d*closing/M+internal/2,-2*h*closing/M];
  const f=surface.field(x[1]-x[0],x[2]-x[1]);
  const s={h,d,factor,x,v,f,initialV:[...v],K1:equilibrium(f.c1),K2:equilibrium(f.c2),
    t:0,time:0,steps:0,exit:null,crossings:[],linkPass:null,drift:0,history:[],
    probe:null,closest:x[2]-x[1],maxV:f.V};
  s.energy=kinetic(s)+f.V;
  record(s);
  return s;
}

// LP-096's U(1) observer uses a small positive seed above threshold. The
// response clock is an explicit display parameter. It cannot alter forces.
function observe(k, old, current, duration) {
  const c=(old+current)/2;
  return relax(c,c>2/3?Math.max(.02,k):k,duration,1);
}

// V(r12,r23), r12=x₂−x₁ and r23=x₃−x₂. Chain rule gives exactly cancelling
// forces (V₁, V₂−V₁, −V₂). Half-kick, drift, re-evaluate, half-kick.
export function advance(surface, s, p, dt=STEP) {
  if (s.exit) return;
  const {x,v,f,h,d,factor}=s, u=.5*dt*factor;
  const w0=v[0]+u*f.da/h, w1=v[1]+u*(f.db-f.da)/h, w2=v[2]-u*f.db/d;
  const x0=x[0]+dt*w0, x1=x[1]+dt*w1, x2=x[2]+dt*w2;
  const a=x1-x0, b=x2-x1, g=surface.field(a,b);
  if (!g) {
    s.exit='boundary';
    return;
  }
  x[0]=x0; x[1]=x1; x[2]=x2;
  v[0]=w0+u*g.da/h; v[1]=w1+u*(g.db-g.da)/h; v[2]=w2-u*g.db/d;
  s.f=g;
  s.time=++s.steps*dt;
  if (!p.frozen) {
    s.K1=observe(s.K1,f.c1,g.c1,p.response*dt);
    s.K2=observe(s.K2,f.c2,g.c2,p.response*dt);
  }
  s.maxV=Math.max(s.maxV,g.V);
  s.closest=Math.min(s.closest,b);
  s.drift=Math.max(s.drift,Math.abs(g.V+kinetic(s)-s.energy));
  if ((a>=b)!==Boolean(s.crossings.length%2)) s.crossings.push(s.time);
  if (s.K2>=s.K1 && s.linkPass===null) s.linkPass=s.time;
  // Outgoing fragment centre of mass, rather than a turning bond length.
  const R=surface.data.launch;
  if (a+b*d/(h+d)>=R && (v[1]*h+v[2]*d)/(h+d)>v[0]) s.exit='exchange';
  else if (b+a*.5>=R && v[2]>(v[0]+v[1])/2) s.exit='return';
}

export function tick(surface,s,p) {
  s.t++;
  if (s.exit) return;
  const refinement=p.fine?2:1;
  for (let i=0;i<PER_TICK*refinement && !s.exit;i++) advance(surface,s,p,STEP/refinement);
  if (s.t===TICKS && !s.exit) s.exit='timeout';
  record(s);
}
