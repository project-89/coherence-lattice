/**
 * An infinite plane represented by a periodic solution and a finite square
 * of exceptions. All four components of each address are recoverable.
 * A single changed link can exert an extra pull on the next tick even if
 * the neighbours' phases still agree with their unperturbed images.
 *
 * The optional finite oracle follows its own trajectory. It only reads
 * the initial motif and receives the same external kicks. A decoded site
 * never reads the oracle. This file has no graphics or timekeeping.
 */
import {DT,ETA,rnd,response,TAU} from '../world/field.js';

export const PATCH=24, END=64, SIZE=192, HALF=SIZE/2;
export const mod=(x,n)=>(x%n+n)%n;
const square=(x,y)=>Math.max(Math.abs(x),Math.abs(y));
const keys=['phase','speed','east','south'];

function grid(w){
  const buf=()=>new Float64Array(w*w);
  return {w,phase:buf(),speed:buf(),east:buf(),south:buf()};
}
function copy(a,i,b,j) {
  a.phase[i]=b.phase[j];a.speed[i]=b.speed[j];
  a.east[i]=b.east[j];a.south[i]=b.south[j];
}
function motif(p,seed,carry) {
  const w=Number(p.tile),g=grid(w), roll=rnd(seed);
  for(let j=0,k=0;j<w;j++)for(let i=0;i<w;i++,k++){
    const u=TAU*(i+.16)/w,v=TAU*(j+.23)/w;
    g.phase[k]=p.texture==='flat'?0:p.texture==='noise'?TAU*roll():
      Math.atan2(Math.sin(v)+.32*Math.sin(2*u-v),
        Math.cos(u)-.33*Math.cos(2*v+u))+.59*Math.sin(u+v);
    g.speed[k]=p.texture==='flat'?0:1.15+.1*(roll()-.5)+.16*Math.cos(2*u-v);
    g.east[k]=g.south[k]=p.link;
    if(carry&&j===0)g.phase[k]=Math.PI*carry.profile[Math.floor(32*i/w)];
  }
  return g;
}

export const home=(g,x,y)=>mod(x,g.w)+mod(y,g.w)*g.w;
const index=(r,x,y)=>x+r+(2*r+1)*(y+r);
const occupied=(s,x,y)=>Math.abs(x)<=s.r&&Math.abs(y)<=s.r;
function fill(dst,i,s,x,y){
  if(occupied(s,x,y))copy(dst,i,s.local,index(s.r,x,y));
  else copy(dst,i,s.bg,home(s.bg,x,y));
}
export function readCell(s,x,y){
  const open=occupied(s,x,y);
  const a=open?s.local:s.bg,k=open?index(s.r,x,y):home(a,x,y);
  return {phase:a.phase[k],speed:a.speed[k],east:a.east[k],south:a.south[k],open};
}
export const atFarBank=(s,depth,x,y)=>{
  // The second window is separated by a whole power of two *tiles*.
  // Compute on the quotient before converting back to Number. This remains
  // meaningful when a floating-point address could no longer keep x + 1.
  const stride=BigInt(s.bg.w);
  const coordinate=BigInt(x)+(1n<<BigInt(depth))*stride;
  const xi=Number((coordinate%stride+stride)%stride),k=home(s.bg,xi,y);
  const a=s.bg;
  return {x:coordinate.toString(),phase:a.phase[k],speed:a.speed[k],east:a.east[k],south:a.south[k]};
};

// For both solvers the inputs are old states including a one-site halo.
// Neither advance depends on a yet-to-be-written output.
function stencil(a,fixed){
  const w=a.w-2,b=grid(w);
  const {phase,speed,east,south}=a;
  const x=new Float64Array(phase.length),y=new Float64Array(phase.length);
  for(let i=0;i<phase.length;i++){
    x[i]=Math.cos(phase[i]);y[i]=Math.sin(phase[i]);
  }
  for(let j=0,k=0;j<w;j++)for(let i=0,t=1+(j+1)*a.w;i<w;i++,k++,t++){
    const u=t-a.w,v=t+a.w,c=x[t],d=y[t],right=east[t],below=south[t];
    const dx=speed[t]
      +right*(c*y[t+1]-d*x[t+1])-east[t-1]*(x[t-1]*d-y[t-1]*c)
      +below*(c*y[v]-d*x[v])-south[u]*(x[u]*d-y[u]*c);
    b.phase[k]=phase[t]+DT*dx;
    b.speed[k]=speed[t];
    b.east[k]=fixed?right:right+DT*ETA*((c*x[t+1]+d*y[t+1])*response(right)-right*.25);
    b.south[k]=fixed?below:below+DT*ETA*((c*x[v]+d*y[v])*response(below)-below*.25);
  }
  return b;
}
export function torus(g,fixed){
  const a=grid(g.w+2);
  for(let j=-1,k=0;j<=g.w;j++)for(let i=-1;i<=g.w;i++)copy(a,k++,g,home(g,i,j));
  return stencil(a,fixed);
}
function window(s,r){
  const a=grid(2*r+1);
  for(let j=-r,t=0;j<=r;j++)for(let i=-r;i<=r;i++)fill(a,t++,s,i,j);
  return a;
}
function resize(s,r){
  s.local=r<0?null:window(s,r);
  s.r=r;
}
const same=(a,i,b,j)=>Object.is(a.phase[i],b.phase[j])&&Object.is(a.speed[i],b.speed[j])&&
  Object.is(a.east[i],b.east[j])&&Object.is(a.south[i],b.south[j]);
function trim(s){
  let r=-1;
  for(let j=-s.r,k=0;j<=s.r;j++)for(let i=-s.r;i<=s.r;i++,k++){
    const d=square(i,j);
    if(d>r&&!same(s.local,k,s.bg,home(s.bg,i,j)))r=d;
  }
  if(r<s.r)resize(s,r);
}

export function start(p,seed,carry){
  const s={bg:motif(p,seed,carry),local:null,r:-1,t:0,x:0,y:0,
    last:-100,taps:0,work:0,lastWork:0,firstError:null,peak:0,
    resting:!carry&&p.texture==='flat'&&p.link===1};
  if(p.audit){
    s.dense=grid(SIZE);
    for(let j=-HALF,k=0;j<HALF;j++)for(let i=-HALF;i<HALF;i++)copy(s.dense,k++,s.bg,home(s.bg,i,j));
  }
  if(p.touch)tap(s,p,0,0);
  audit(s);
  return s;
}
function tap(s,p,x,y){
  if(!p.angle)return;
  const radius=p.brush;
  const reach=square(x,y)+radius;
  if(reach>s.r)resize(s,reach);
  for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
    const d2=i*i+j*j;
    if(d2>radius*radius)continue;
    const angle=p.angle*Math.exp(-2*d2/(radius*radius||1));
    s.local.phase[index(s.r,i+x,j+y)]+=angle;
    if(s.dense)s.dense.phase[x+i+HALF+(j+y+HALF)*SIZE]+=angle;
  }
  s.x=x;s.y=y;s.taps++;s.last=s.t;
}
export function advance(s,p){
  // In the blind control the adjacent sites are discarded, even if a
  // changed bond would have made their next state different.
  const r=s.r<0?-1:s.r+(p.boundary==='shut'?0:1);
  const next=r<0?null:stencil(window(s,r+1),p.fixed);
  const background=torus(s.bg,p.fixed);
  s.r=r;s.bg=background;s.local=next;
  s.t++;
  s.lastWork=s.bg.w**2+(next?next.w**2:0);
  s.work+=s.lastWork;
  if(p.boundary==='trim')trim(s);
  if(s.dense)s.dense=torus(s.dense,p.fixed);
  audit(s);
}
export function intervene(s,p,e){
  if(e.id==='point'){
    s.x=Math.round((e.x*2-1)*PATCH);
    s.y=Math.round((e.y*2-1)*PATCH);
  }
  if(e.id==='touch'||(e.id==='point'&&!p.inspect))tap(s,p,s.x,s.y);
  if(e.id==='quarter'){
    s.example=s.resting&&s.t===0&&s.taps===0;
    tap(s,{...p,angle:Math.PI/2,brush:0},0,0);
  }
  audit(s);
}
const error=(a,i,b,j)=>Math.max(Math.abs(a.phase[i]-b.phase[j]),
  Math.abs(a.east[i]-b.east[j]),Math.abs(a.south[i]-b.south[j]),Math.abs(a.speed[i]-b.speed[j]));

function audit(s){
  const {dense,bg,r,local}=s;
  let misses=0,difference=0,changed=0,maximum=0;
  // The central square of the torus has the same spacing and address.
  // No disturbance can meet itself through the seam during this trial.
  const side=dense?HALF:Math.max(r+1,0);
  for(let j=-side,k=0;j<side;j++)for(let i=-side;i<side;i++,k++){
    const inside=occupied(s,i,j),b=home(bg,i,j);
    const a=inside?local:bg,t=inside?index(r,i,j):b;
    if(inside&&!same(a,t,bg,b)){
      changed++;
      maximum=Math.max(maximum,error(a,t,bg,b));
    }
    if(dense&&!same(a,t,dense,k)){
      misses++;difference=Math.max(difference,error(a,t,dense,k));
    }
  }
  if(misses&&s.firstError===null)s.firstError=s.t;
  s.peak=Math.max(s.peak,difference);
  s.audit={changed,maximum,difference,misses};
}
export function measure(s,p){
  const {bg,local,dense,work,lastWork,t}=s;
  const exceptional=local?local.w**2:0,n=bg.w**2+exceptional;
  const here=readCell(s,s.x,s.y),far=atFarBank(s,p.depth,s.x,s.y);
  return {special:exceptional,states:n,copies:bg.w**2,
    changes:s.audit.changed,window:s.r<0?0:s.r*2+1,
    misses:dense?s.audit.misses:null,error:dense?s.audit.difference:null,
    largest:dense?s.peak:null,first:dense?s.firstError:null,
    work:t?lastWork:null,allSteps:work,baseline:t&&dense?t*SIZE**2:null,
    saving:t?100*(1-work/(t*SIZE**2)):null,
    near:here.phase,far:far.phase,gap:Math.abs(here.phase-far.phase),
    material:Math.max(Math.abs(here.east-far.east),Math.abs(here.south-far.south)),
    reach:p.depth+Math.log2(bg.w),change:s.audit.maximum,eastern:readCell(s,1,0).phase,
    referenceEast:dense?dense.phase[HALF*SIZE+HALF+1]:null};
}

export function sample(s,x,y){
  const k=home(s.bg,x,y),i=occupied(s,x,y)?index(s.r,x,y):-1;
  const a=i===-1?s.bg:s.local,j=i===-1?k:i;
  const q=s.dense&&x>=-HALF&&x<HALF&&y>=-HALF&&y<HALF;
  return [a.phase[j],a.east[j],a.south[j],a.phase[j]-s.bg.phase[k],
    q?error(a,j,s.dense,x+HALF+(y+HALF)*SIZE):null];
}
export function rows(s){
  const columns=['x','y','phase','natural_rate','east','south','in_square','delta_phase','max_state_error'];
  const rows=[];
  for(let j=-HALF;j<HALF;j++)for(let i=-HALF;i<HALF;i++){
    const c=readCell(s,i,j),[,,,delta,e]=sample(s,i,j);
    rows.push([i,j,...keys.map(k=>c[k]),+c.open,delta,e]);
  }
  return {columns,rows};
}
