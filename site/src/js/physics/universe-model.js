import {R0} from '../common.js';

// Each undirected edge belongs to the site at its left or top. Boundaries
// are open. There are no bonds across opposite edges of the square.
export const sizes=[1,2,2,16,64,320];
export const stepSize=.04;
const tau=Math.PI*2;
const table=Float64Array.from({length:4097},(_,i)=>R0(i/1024));
export function response(k){
  // Starting in [0,4], the Euler map stays there because |cos Δ| ≤ 1
  // and 0 ≤ R0(k) ≤ min(k/2,1). Linear interpolation for large grids.
  if(k>=4||k<0)return R0(k);
  const a=k*1024,i=a|0;
  return table[i]+(a-i)*(table[i+1]-table[i]);
}
export function field(scale) {
  const w=sizes[scale],h=scale<3?1:w,count=w*h;
  const array=()=>new Float64Array(count);
  const phase=array(),east=array(),south=array(),speed=array();
  const f={w,h,count,scale,phase,east,south,speed,dx:array(),x:array(),y:array(),ticks:0};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const q=j*w+i,u=(i+.5)/w,v=(j+.5)/h;
    // A reproducible wave packet with two known opposite phase defects,
    // plus small, deterministic site-scale variation. Texture is supplied.
    const r=Math.hypot(u-.64,v-.39);
    phase[q]=scale<3?-.45+i*2.42 :
      4.2*Math.sin(5*u+3*v)+3.3*Math.cos(8*v-5*u)+3.6*Math.cos(17*r)
      +Math.atan2(v-.39,u-.64)-Math.atan2(v-.62,u-.29)
      +.24*Math.sin(i*31.81+j*7.62);
    speed[q]=scale<3?1.96-i*.92:1.15+.17*Math.cos(8*u+3*v)+.19*Math.sin(i*77.01+j*3.42);
    if (i+1<w && scale>1) east[q]=1;
    if (j+1<h) south[q]=1;
  }
  return f;
}
export function integrate(f,adaptive=true){
  const {w,h,count,phase,x,y,dx,speed,east,south}=f;
  dx.set(speed);
  for(let i=0;i<count;i++){ x[i]=Math.cos(phase[i]);y[i]=Math.sin(phase[i]); }
  // Compute both end forces before modifying the bond. No site reads a
  // neighbour's new phase during this step.
  for(let axis=0;axis<2;axis++){
    const K=axis?south:east, stride=axis?w:1;
    const limit=axis?w*(h-1):count;
    for(let i=0;i<limit;i++){
      const k=K[i];
      if (!k) continue;
      const j=i+stride;
      const pull=k*(x[i]*y[j]-y[i]*x[j]);
      dx[i]+=pull;
      dx[j]-=pull;
      if (adaptive) K[i]+=stepSize*.65*((x[i]*x[j]+y[i]*y[j])*response(k)-.25*k);
    }
  }
  for(let i=0;i<count;i++) phase[i]+=stepSize*dx[i];
  f.ticks++;
}
export function pulse(f,i) {f.phase[i]+=2.45;}
const short=x=>x-tau*Math.floor(x/tau+.5);
export function winding(f,i) {
  if(i%f.w===f.w-1||i>=f.count-f.w)return 0;
  const p=f.phase,a=p[i],b=p[i+1],c=p[i+1+f.w],d=p[i+f.w];
  return Math.round((short(b-a)+short(c-b)+short(d-c)+short(a-d))/tau)||0;
}
export function bond(f,i){
  if(f.scale<2)return null;
  const start=(i%f.w===f.w-1)?i-1:i;
  return {start,end:start+1,k:f.east[start]};
}

// The unperturbed copy advances independently. Rebuild scratch arrays
// instead of sharing any writable state with the pulse arm.
export function sibling(f) {
  const other=field(f.scale);
  for(const key of ['phase','speed','east','south'])other[key].set(f[key]);
  other.ticks=f.ticks;
  return other;
}
export function deviation(f,other,q) {
  return Math.abs(short(f.phase[q]-other.phase[q]));
}
