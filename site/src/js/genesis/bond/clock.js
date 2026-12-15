/**
 * Hydrogen in a moving even singlet basis. One hand represents a real ray.
 * Nuclear motion reads the force of that hand. The analytic minimum, the
 * other symmetry sectors and a separate nuclear trajectory audit the fold.
 */
import {relax} from '../matter/physics.js';

export const PREP=36, END=516, DT=.04, INNER=.2;
export const limits={loose:1e-3,medium:1e-5,tight:1e-8};
export const bohrRange=[.65,10];
const clamp=x=>Math.min(1,Math.max(-1,x));
const unit=(u,v)=>{
  const n=Math.hypot(u,v);
  return [u/n,v/n];
};
export function landscape(o) {
  const {a,b,m,da,db,dm}=o;
  const A=Math.hypot(a,b);
  if(!(A>0))throw Error('No unique direction for this electronic problem.');
  const x=-a/A,y=-b/A;
  const E=m-A,F=-dm-da*x-db*y;
  return {...o,A,x,y,E,F,gap:Math.min(m+A,o.odd,o.triplet)-E};
}
export function evaluate(o,u,v) {
  const d=Math.hypot(u-o.x,v-o.y);
  const force=-o.dm-o.da*u-o.db*v;
  const error=.5*o.A*d*d;
  const bound=d*Math.hypot(o.da,o.db);
  return {u,v,error,bound,force,energy:o.E+error,difference:Math.abs(force-o.F),
    fidelity:Math.max(0,1-.25*d*d),safeSign:Math.abs(force)>bound};
}

// Exact integration of dα/dτ = k sin(φ−α) for one held gain. Work in the
// target frame. Near the antipode use a cotangent to avoid cancellation.
// A hand balanced exactly on the upper eigenstate never moves by this law.
export function turn(o,w,k) {
  const c=clamp(o.x*w.u+o.y*w.v);
  const s=o.x*w.v-o.y*w.u;
  const gain=Math.exp(-k*INNER);
  if(c<0&&Math.abs(s)<=2e-15)return null;
  const z=c>=0?s*gain/(1+c):s/((1-c)*gain);
  const C=(c>=0?1:-1)*(1-z*z)/(1+z*z),S=2*z/(1+z*z);
  return evaluate(o,...unit(o.x*C-o.y*S,o.y*C+o.x*S));
}
const aligned=o=>evaluate(o,o.x,o.y);
function pass(w,p){
  const limit=limits[p.grade];
  return w.error<=limit&&(p.rule==='energy'||w.bound<=limit);
}
function update(s,p,o,w,k,cap) {
  if(p.rule==='exact')return {w:aligned(o),k,ok:true};
  for(let j=0;j<cap&&!pass(w,p);j++) {
    const next=turn(o,w,k);
    if(!next)return {w,k,ok:false,reason:'antipode'};
    // Lie splitting. The overlap of the two real rays is independent
    // of their global signs. This CLR convention is the one in LP-096.
    if(!p.frozen) k=relax(next.fidelity,k,INNER,2);
    w=next;
    s.work++;
  }
  return {w,k,ok:pass(w,p)};
}
function inspect(s,p) {
  const {w}=s;
  s.maxForce=Math.max(s.maxForce,w.difference);
  s.maxEnergy=Math.max(s.maxEnergy,w.error);
  if(w.bound>limits[p.grade])s.outside++;
  if(w.difference>limits[p.grade])s.misses++;
  if(w.force*s.o.F<0)s.wrong++;
  s.checked++;
}
const inRange=r=>r>=bohrRange[0]&&r<=bohrRange[1];

export function begin(model,p,carry) {
  const o=landscape(model.at(p.distance));
  const angle=carry?Math.PI*carry.profile[0]:p.angle*Math.PI/180;
  const w=p.rule==='exact'?aligned(o):p.opposite&&!carry?evaluate(o,-o.x,-o.y):evaluate(o,Math.cos(angle),Math.sin(angle));
  const factor=model.acceleration*2/model.masses[p.isotope];
  const s={o,w,k:p.gain,factor,velocity:p.kick,step:0,steps:0,time:0,work:0,
    shadow:{r:o.r,velocity:p.kick,F:o.F},original:o.E+p.kick*p.kick/(2*factor),
    maxForce:0,maxEnergy:0,misses:0,outside:0,wrong:0,checked:0,drift:0,
    last:0,edits:0,toCheck:true,stop:null,pending:null,history:[],probe:null};
  record(s);
  return s;
}
export function setHand(s,p,angle){
  if(p.rule==='exact'||s.stop==='range'||s.stop==='sector')return;
  s.w=evaluate(s.o,Math.cos(angle),Math.sin(angle));
  s.stop=null;
  s.pending=null;
  s.edits++;
  s.toCheck=true;
  s.probe=null;
  s.history.pop();
  record(s);
}
function refuse(s,reason,pending=null){
  s.stop=reason;
  s.pending=pending;
}
function reference(s,model,h) {
  if(!s.shadow)return;
  const {r,velocity,F}=s.shadow;
  const v=velocity+.5*h*F*s.factor;
  const next=r+h*v;
  if(!inRange(next)){s.shadow=null;return;}
  const floor=landscape(model.at(next));
  if(floor.gap<=1e-7){s.shadow=null;return;}
  s.shadow={r:next,F:floor.F,velocity:v+.5*h*s.factor*floor.F};
}
function move(s,p,model,h) {
  // No half-kick is committed if the new electronic state fails.
  const v=s.velocity+.5*h*s.factor*s.w.force;
  const r=s.o.r+h*v;
  if(!inRange(r))return refuse(s,'range');
  const o=landscape(model.at(r));
  if(o.gap<=1e-7)return refuse(s,'sector');
  const next=update(s,p,o,evaluate(o,s.w.u,s.w.v),s.k,p.budget);
  if(!next.ok)return refuse(s,next.reason||'budget',{r,bound:next.w.bound,error:next.w.error});
  s.velocity=v+.5*h*s.factor*next.w.force;
  s.o=o;s.w=next.w;s.k=next.k;
  s.steps++;
  s.time=s.steps*h;
  s.drift=Math.max(s.drift,Math.abs(mechanical(s)-s.original));
  inspect(s,p);
  reference(s,model,h);
}
const mechanical=s=>s.o.E+s.velocity**2/(2*s.factor);
function record(s) {
  const {o,w}=s;
  s.history.push({step:s.step,time:s.time,r:o.r,exact:s.shadow?.r??null,
    u:w.u,v:w.v,x:o.x,y:o.y,k:s.k,force:w.force,ref:o.F,bound:w.bound,error:w.error,
    work:s.work,drift:mechanical(s)-s.original});
}
export function step(s,p,model) {
  if(s.stop)return;
  const used=s.work;
  s.step++;
  if(s.o.gap<=1e-7)return refuse(s,'sector');
  if(s.step<=PREP||!pass(s.w,p)) {
    const result=update(s,p,s.o,s.w,s.k,s.step<=PREP?1:p.budget);
    s.w=result.w;
    s.k=result.k;
    if(result.reason)refuse(s,result.reason);
    else if(!result.ok&&s.step>PREP)refuse(s,'budget');
  }
  if(s.step>PREP&&!s.stop){
    // Include the initial half-kick and each new geometry once. If a
    // hand was reset manually, recheck before using its force.
    if(s.toCheck){inspect(s,p);s.toCheck=false;}
    const n=p.fine?2:1;
    for(let j=0;j<n&&!s.stop;j++)move(s,p,model,DT/n);
  }
  s.last=s.work-used;
  record(s);
}
export function measure(s){
  const {w,o}=s;
  return {distance:o.r,time:s.time,force:w.force,exact:o.F,excess:w.error,
    bound:w.bound,error:w.difference,stiffness:s.k,shared:w.fidelity,weight:(1+w.u)/2,
    maxForce:s.checked?s.maxForce:null,maxEnergy:s.checked?s.maxEnergy:null,
    checks:s.checked,outside:s.outside,misses:s.misses,wrong:s.wrong,work:s.work,
    effort:s.last,velocity:s.velocity,drift:s.drift,
    reference:s.shadow?.r??null,separation:s.shadow?Math.abs(o.r-s.shadow.r):null,
    binding:2*o.atomic-o.E,gap:o.gap,energy:w.energy,minimum:o.E,mechanical:mechanical(s),
    total:mechanical(s)-2*o.atomic,sign:w.safeSign?1:0,rejected:s.stop?1:0,
    sampled:s.probe==null?null:s.history[s.probe].r};
}
