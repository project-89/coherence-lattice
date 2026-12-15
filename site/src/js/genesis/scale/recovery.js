import {exactResponse} from '../world/field.js';
import {loadData} from '../spacetime/shared.js';

export let scaleData;
export async function prepare(){scaleData??=await loadData('genesis/scale.json');}
export const duration=240;
const dt=.002, substeps=25;

// I₂(2K)/I₁(2K). For the positive, small couplings here the series is
// preferable to subtracting two nearly equal Bessel function values.
export function spinResponse(k) {
  const q=k*k;
  let i1=1,i2=1,term=1;
  for(let j=1;j<=56;j++){
    term*=q/(j*(j+1));
    i1+=term;
    i2+=term*2/(j+2);
    if(term<1e-18)break;
  }
  return .5*k*i2/i1;
}
const response=(k,group)=>group==='U1'?exactResponse(k):spinResponse(k);
function slope(k,p){
  return .8*response(k,p.group)-2*k/Number(p.r);
}
function derivative(k,g) {
  const v=response(k,g);
  return g==='U1'?1-v/k-v*v:2-3*v/k-2*v*v;
}
function lift(p) {
  let lo=.00001, hi=4;
  for(let k=0;k<55;k++){
    const mid=(lo+hi)/2;
    if(slope(mid,p)>0)lo=mid;
    else hi=mid;
  }
  const initial=(lo+hi)/2, floor=initial*.72;
  const mu=2/Number(p.r)-.8*derivative(floor,p.group);
  const margin=slope(floor,p);
  const delta=p.drive==='none'?0:margin*p.strain;
  const valid=mu>0&&delta<margin;
  return {initial,mu,margin,delta,floor,valid};
}

const gap=s=>Math.abs(s.fine-s.fold);
function bound(s) {
  if(!s.valid||s.outside)return null;
  const m=Math.exp(-s.mu*(s.tick*substeps-s.epoch)*dt);
  return m*s.gap0+(1-m)*s.delta/s.mu;
}
export function observe(s) {
  return {time:s.tick*dt*substeps,fine:s.fine,coarse:s.fold,gap:gap(s),ceiling:bound(s),
    margin:s.margin-s.delta,inside:+!s.outside,rate:s.mu,baseline:s.offset,lower:s.floor,
    excess:s.maxExcess,step:s.tick*substeps};
}
function log(s) {
  s.line[s.tick]=[s.fine,s.fold,bound(s),s.offset];
}
export function init(p) {
  const base=lift(p);
  const s={...base,tick:0,epoch:0,gap0:p.bump,fine:base.initial,fold:base.initial+p.bump,
    offset:p.bump,maxExcess:null,line:[],jumps:[],outside:false};
  log(s);return s;
}
export function step(s,p) {
  const drive=p.drive==='oscillate'?t=>s.delta*Math.cos(1.7*t):()=>-s.delta;
  for(let n=0;n<substeps;n++) {
    const t=(s.tick*substeps+n)*dt;
    const f=s.fine+.5*dt*(slope(s.fine,p)+drive(t));
    const c=s.fold+.5*dt*slope(s.fold,p);
    s.fine+=dt*(slope(f,p)+drive(t+dt*.5));
    s.fold+=dt*slope(c,p);
    if(s.fine<s.floor||s.fold<s.floor)s.outside=true;
    if(s.valid&&!s.outside) {
      const m=Math.exp(-s.mu*(s.tick*substeps+n+1-s.epoch)*dt);
      const excess=gap(s)-m*s.gap0-(1-m)*s.delta/s.mu;
      s.maxExcess=Math.max(s.maxExcess??-Infinity,excess);
    }
  }
  s.tick++;
  log(s);
}
export function event(s,p,e) {
  if(e.id!=='disturb')return;
  s.fold+=.4;
  s.offset+=.4;
  s.epoch=s.tick*substeps;
  s.gap0=gap(s);
  s.jumps.push(s.tick);
  log(s);
}
export function rows(){
  return {columns:['group','side','block','boundary','seed','live_offset_rms','fixed_offset_rms',
      'live_unperturbed_rms_rad','fixed_unperturbed_rms_rad'],
    rows:scaleData.clumps.flatMap(x=>x.per_seed.map(a=>[x.group,x.L,x.b,x.bc,a.seed,a.k_err_pure_pert_rms,
      a.k_err_F_pert_rms,a.rms_L_kir_evolving_Kint,a.rms_F_kir]))};
}
