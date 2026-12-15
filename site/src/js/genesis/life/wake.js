// Diagnostics and interventions on the two clock fields. No positions,
// scores or measurements feed back into either field's time integration.
import {DT,TAU,wrap} from '../world/field.js';

export const centre = f => Math.floor(f.h/2)*f.w + Math.floor(f.w/2);
function neighbours(f,q) {
  const x=q%f.w;
  return [
    ['N',(q+f.count-f.w)%f.count],
    ['E',x===f.w-1?q+1-f.w:q+1],
    ['S',(q+f.w)%f.count],
    ['W',x===0?q+f.w-1:q-1]
  ];
}

// Links are stored only on the east and south edges. These four values
// belong to the old slice, before the probe has had a chance to alter K.
function ports(f,q) {
  const [n,e,s,w]=neighbours(f,q);
  return [[...n,f.south[n[1]]],[...e,f.east[q]],[...s,f.south[q]],[...w,f.east[w[1]]]];
}

export function linkDistance(a,b) {
  let sum=0;
  for(let j=0;j<a.count;j++){
    sum+=(a.east[j]-b.east[j])**2+(a.south[j]-b.south[j])**2;
  }
  return Math.sqrt(sum/(2*a.count));
}

export function flatten(s) {
  for(const {f} of [s.live,s.twin]){
    f.phase.fill(0);
    // Equal natural rates remove the other source of spatial structure.
    // The common rotation and every adaptive bond keep advancing.
    f.speed.fill(0);
  }
  s.flat={at:s.t,links:linkDistance(s.live.f,s.twin.f)};
  s.test=null;
  s.drop=null;
}

export function predictions(a,b,q){
  const other=ports(b,q);
  return ports(a,q).map(([name,site,k],j)=>{
    const delta=k-other[j][2];
    return {name,site,delta,predicted:DT*delta,actual:null};
  });
}

// The first kick must be from a common, flat preparation. Subsequent
// interventions cannot silently change the one-tick experiment.
export function quarter(s,q) {
  if(!s.flat || s.test)return;
  const a=s.live.f,b=s.twin.f;
  const readings=predictions(a,b,q);
  s.test={at:s.t,q,readings,residual:null,outside:null,peak:null};
  for(const f of [a,b])f.phase[q]=wrap(f.phase[q]+Math.PI/2);
}

export function readQuarter(s){
  const r=s.test;
  if(!r || s.t!==r.at+1)return;
  const a=s.live.f.phase,b=s.twin.f.phase;
  r.residual=0;r.outside=0;r.peak=0;
  const seen=new Set([r.q]);
  for(const edge of r.readings){
    seen.add(edge.site);
    edge.actual=wrap(a[edge.site]-b[edge.site]);
    r.residual=Math.max(r.residual,Math.abs(edge.actual-edge.predicted));
    r.peak=Math.max(r.peak,Math.abs(edge.actual));
  }
  for(let j=0;j<a.length;j++)if(!seen.has(j))r.outside=Math.max(r.outside,Math.abs(wrap(a[j]-b[j])));
}

// Walk clockwise round a square on the periodic mesh. A half turn has no
// preferred sign, so exclude those plaquettes from oriented counts.
export function circulation(f,visit) {
  let positive=0,negative=0,unresolved=0;
  const p=f.phase;
  for(let j=0;j<f.count;j++){
    const x=j%f.w, k=x===f.w-1?j+1-f.w:j+1, r=(k+f.w)%f.count, u=(j+f.w)%f.count;
    const a=wrap(p[k]-p[j]),b=wrap(p[r]-p[k]),c=wrap(p[u]-p[r]),d=wrap(p[j]-p[u]);
    if(Math.max(Math.abs(a),Math.abs(b),Math.abs(c),Math.abs(d))>=Math.PI-1e-10){
      unresolved++;
      continue;
    }
    const turns=Math.round((a+b+c+d)/TAU);
    if(!turns)continue;
    if(turns>0)positive++;else negative++;
    visit?.(x+1,Math.floor(j/f.w)+1,turns);
  }
  return {positive,negative,unresolved};
}
