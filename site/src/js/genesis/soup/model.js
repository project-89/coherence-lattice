import {N,L,point,STEP,HOLD,LAST,energy,advance,fresh,potential} from './lattice.js';
import {scan,windingStudy,block} from './topology.js';
import {threads} from './threads.js';
import {loadData} from '../spacetime/shared.js';

export let evidence;
let raw;
export async function prepare() {
  evidence??=await loadData('genesis/soup.json');
  evidence.refinements??=await loadData('genesis/soup-time.json');
  if(raw)return;
  const local=import.meta.url.startsWith('file:');
  const url=new URL(local&&import.meta.url.includes('/src/js/')?'../../../../public/data/genesis/soup.bin':
    '../../../data/genesis/soup.bin',import.meta.url);
  let bytes;
  if(local){
    const {readFile}=await import('node:fs/promises');
    bytes=await readFile(url);
  }else{
    const response=await fetch(url);
    if(!response.ok)throw Error('The hot starts are unavailable.');
    bytes=new Uint8Array(await response.arrayBuffer());
  }
  if(evidence.L!==L||bytes.length!==evidence.binary.bytesPerFixture*evidence.fixtures.length)
    throw Error('Incomplete hot starts.');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  raw=Float64Array.from({length:bytes.length/8},(_,i)=>view.getFloat64(i*8,true));
}
export function fields(id) {
  const t=9*id*N;
  return {u:raw.slice(t,t+2*N),q:raw.slice(t+2*N,t+6*N),k:raw.slice(t+6*N,t+9*N)};
}
export function init(p,seed){
  const start=p.start==='new'?fresh(seed,evidence.Kvac):fields(Number(p.start));
  const s={...start,weight:evidence.e4*p.weight,zero:potential(evidence.Kvac)-evidence.Kvac,
    dt:p.half?STEP/2:STEP,n:0,t:0,tick:0,stalled:false,cuts:0,folds:0,
    submitted:0,refused:0,version:0,lastChange:null,probe:null,slice:null,first:null};
  s.energy=energy(s,s);
  return s;
}
export const shownStep=t=>t<=40?t:40+4*(t-40);
export function step(s,p) {
  if(s.tick>=LAST||s.stalled)return;
  const target=shownStep(++s.tick)*(p.half?2:1);
  while(s.n<target&&!s.stalled)advance(s,p);
  s.version++;
  if(s.n===HOLD*(p.half?2:1))s.first=scan(s.q).degree;
}

// Analyses are observations of a given version. No cached value is an input
// to a time step. Only an explicit 'pool' intervention writes a projection.
const cache=new WeakMap();
export function look(s,p) {
  const existing=cache.get(s);
  const key=[s.version,p.mask,p.threshold].join('/');
  if(existing?.key===key)return existing;
  const result=windingStudy(s,p);
  let k=0;
  for(let j=0;j<3*N;j++)k+=s.k[j];
  result.mean=k/(3*N);
  result.key=key;
  result.other=scan(s.q,true).degree;
  result.delta=result.kept===512?0:energy({u:result.U,q:result.Q,k:s.k},s).total-s.energy.total;
  cache.set(s,result);
  return result;
}
export function ropes(s,p){
  const a=look(s,p);
  const key=[p.longitude,p.latitude].join('/');
  if(a.selection!==key){
    a.selection=key;
    a.threads=threads(s.q,p.longitude,p.latitude);
  }
  return a.threads;
}
export const layer=s=>s.slice??(s.probe==null?null:s.probe&15);
export const zAt=(s,a)=>layer(s)??(a.peak&15);
export function extent(trials){
  let max=0;
  for(const {state:s,params:p} of trials){
    const a=look(s,p),z=zAt(s,a);
    for(let i=z;i<N;i+=L)max=Math.max(max,Math.abs(a.charge[i]),Math.abs(a.foldCharge[i]));
  }
  return max;
}
export function event(s,p,e){
  if(e.id==='point'&&e.view==='cohorts'){
    s.archiveRow=Math.min(13,Math.floor(e.y*14));
    s.archiveCol=Math.min(31,Math.floor(e.x*32));
    return;
  }
  if(e.id==='point'&&e.view==='resolution'){
    s.studyIndex=Math.min(10,Math.floor(e.y*11));return;
  }
  if(e.id==='pool'){
    const a=look(s,p);
    s.submitted++;
    if(a.failed||a.bad||a.changes||a.degree==null||a.degree!==a.foldDegree||a.kept===512){
      s.refused++;
      s.lastChange={tick:s.tick,held:true,empty:a.kept===512};
      return;
    }
    s.u.set(a.U);s.q.set(a.Q);
    s.folds++; s.version++;
    s.energy=energy(s,s);
    s.lastChange={tick:s.tick,held:false,delta:a.delta,pooled:512-a.kept};
    return;
  }
  if(e.id==='follow'){s.probe=null;s.slice=null;return;}
  if(e.id==='slice'||e.id==='backSlice'){
    s.slice=(zAt(s,look(s,p))+(e.id==='slice'?1:15))&15;
    s.probe=null;return;
  }
  if(e.id!=='point'||e.view!=='section')return;
  if(e.y<.5){
    s.probe=Math.min(N-1,Math.floor(e.x*N));
    s.slice=s.probe&15;
  }else{
    s.probe=null;
    s.slice=Math.min(15,Math.floor(e.x*16));
  }
}

export const archive=(s,p)=>s.tick===LAST&&!s.stalled&&!s.folds&&p.start!=='new'&&
  p.weight===1&&!p.frozen&&!p.half?evidence.fixtures[+p.start].archived:null;

export function measure(s,p){
  const a=look(s,p),b=ropes(s,p),arch=archive(s,p);
  return {step:s.n,time:s.t,energy:s.energy.total,quartic:s.energy.quartic,coupling:a.mean,
    degree:a.degree,other:a.other,integral:a.sum,volume:a.mass,
    gold:b.loops[0].length,mint:b.loops[1].length,linked:b.link,
    segments:a.segments,folded:a.foldDegree,remaining:a.foldSegments,changes:a.changes,
    pooled:512-a.kept,coarse:100*(512-a.kept)/512,margin:a.margin,uncertain:a.failed,
    clearance:a.clearance,cuts:a.bad,cycles:a.rounds,delta:a.delta,folds:s.folds,refused:s.refused,
    skipped:s.cuts,stalled:+s.stalled,hold:s.first,persistent:arch?+arch.persistent_B1:null,
    error:arch?Math.abs(arch.E_full-s.energy.total):null,z:zAt(s,a),
    cell:s.probe==null?null:a.charge[s.probe],sample:s.probe==null?null:a.foldCharge[s.probe]};
}
export function rows(s,p) {
  const a=look(s,p);
  return {columns:['x','y','z','u0','u1','q0','q1','q2','q3','Kx','Ky','Kz','charge','pooled_charge',
    'active','flux_x','flux_y','flux_z','pooled_flux_x','pooled_flux_y','pooled_flux_z'],
    rows:Array.from({length:N},(_,i)=>[...point(i),...s.u.subarray(2*i,2*i+2),...s.q.subarray(4*i,4*i+4),
      ...s.k.subarray(3*i,3*i+3),a.charge[i],a.foldCharge[i],a.fine[block(i)],
      ...a.edges.subarray(3*i,3*i+3),...a.foldEdges.subarray(3*i,3*i+3)])};
}
