// Reuse the phase model from The living universe exactly. Two additional
// reference sheets answer a different question: where would these cells be
// now if ONLY the most recent turn had been omitted?
import {tissue,sites,edges,step,disturb,measure,RELEASE,DT} from '../../physics/life-model.js';
import {rnd,wrap} from '../world/field.js';

export const END_SIGNAL=Math.round(RELEASE/DT);
const row=sites.flatMap(({y},i)=>y===0?[i]:[]);
const threshold=Math.cos(Math.PI/8);

export function makeSheet(p,seed,carry){
  const live=tissue({angle:p.axis,feedback:p.preference});
  const draw=rnd(seed);
  if(p.jitter>0)for(let i=0;i<sites.length;i++)live.z[i]+=p.jitter*(2*draw()-1);
  if(carry)row.forEach((i,j)=>{
    live.z[i]=Math.PI*carry.profile[Math.floor(32*(j+.5)/row.length)];
  });
  const fixed=structuredClone(live);
  fixed.adaptive=false;
  return {live,fixed,t:0,trial:0,last:null,control:null,carried:!!carry};
}

export function advanceSheet(s) {
  step(s.live);step(s.fixed);
  if(s.control){step(s.control.live);step(s.control.fixed);}
  s.t++;
}

export function nearest(x,y) {
  let best=Infinity,which=0;
  for(const [i,site] of sites.entries()){
    const d=(site.x-x)**2+(site.y-y)**2;
    if(d<best){best=d;which=i;}
  }
  return which;
}

export function patchEvent(s,p,e) {
  if(e.id==='param'){
    if(e.key==='preference')for(const key of ['live','fixed']){
      s[key].feedback=p.preference;
      if(s.control)s.control[key].feedback=p.preference;
    }
    return;
  }
  if(!['point','turn','centre'].includes(e.id))return;
  const {x,y}=e.id==='point'?sites[nearest(20*e.x-10,20*e.y-10)]:
    {x:e.id==='turn'?-4:0,y:0};
  s.last=s.t;s.trial++;
  s.control={};
  for(const key of ['live','fixed']){
    // The reference includes every earlier disturbance. Neither reference
    // nor the saved old angles can be accessed by the evolution law.
    s.control[key]=structuredClone({...s[key],patch:null});
    disturb(s[key],x,y,p.radius);
  }
}

export function compare(f,control) {
  const baseline=measure(f);
  let near=null,outside=null;
  if(control){
    near=0;outside=0;
    const touched=new Set(f.patch.affected);
    for(let i=0;i<sites.length;i++) {
      const close=Math.cos(f.z[i]-control.z[i])>threshold;
      if(touched.has(i))near+=Number(close);
      else outside+=Number(!close);
    }
  }
  return {...baseline,near,outside};
}

export function readSheet(s){
  const a=compare(s.live,s.control?.live);
  const b=compare(s.fixed,s.control?.fixed);
  return {contrast:a.contrast,near:a.near,fixed:b.near,turned:a.changed??null,
    old:a.restored??null,oldFixed:b.restored??null,leak:a.outside,leakFixed:b.outside,
    seam:a.seam,fixedContrast:b.contrast,since:s.last==null?null:s.t-s.last};
}

export function sheetContact(s){
  const {z}=s.live;
  let x=0,y=0;
  for(const a of z){x+=Math.cos(a);y+=Math.sin(a);}
  return {family:'pulse',order:Math.min(1,Math.hypot(x,y)/z.length),
    profile:Array.from({length:32},(_,i)=>wrap(z[row[Math.floor((i+.5)*row.length/32)]])/Math.PI)};
}

export function sheetRows(s){
  // A site record contains its east, south-east and south-west links so the
  // raw table retains each undirected edge exactly once.
  const rows=[];
  for(const key of ['live','fixed']){
    const f=s[key],q=s.control?.[key],patch=f.patch;
    const records=sites.map(({x,y},i)=>[key,i,x,y,f.cue[i],f.axis[i],f.z[i],
      q?.z[i]??null,patch?.before[i]??null,Number(patch?.affected.includes(i)??false),
      null,null,null,null,null,null]);
    for(const [j,[a,b]] of edges.entries()){
      // Edges are oriented to earlier rows or an earlier site in this row.
      const dx=sites[a].x-sites[b].x;
      const slot=sites[a].y===sites[b].y?10:dx>0?12:14;
      records[b][slot]=f.k[j];records[b][slot+1]=q?.k[j]??null;
    }
    rows.push(...records);
  }
  return {columns:['arm','site','x','y','cue_sign','axis','phase_rad','undisturbed_rad',
    'before_rad','in_patch','east_K','east_undisturbed_K','se_K','se_undisturbed_K',
    'sw_K','sw_undisturbed_K'],rows};
}
