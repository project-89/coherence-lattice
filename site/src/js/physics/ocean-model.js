/**
 * The same open-edge clock and CLR update as the journey, used unchanged.
 * The matched control evolves synchronously. A camera never touches the solver.
 */
import {integrate, stepSize, response} from './universe-model.js';
export {stepSize};
export const TAU=2*Math.PI;
export const scales=[64,256,512,768];
export const scenes=['tides','twins','scatter','level'];
export const wrap=a=>a-TAU*Math.floor(a/TAU+.5);
export const clamp=(a,l,h)=>Math.min(h,Math.max(l,a));

function sheet(n){
  const count=n*n, empty=()=>new Float64Array(count);
  return {w:n,h:n,count,ticks:0,phase:empty(),speed:empty(),east:empty(),south:empty(),
    x:empty(),y:empty(),dx:empty()};
}

export function setSpread(pair,spread) {
  pair.spread=spread;
  const speed=pair.live.speed;
  for(let i=0;i<speed.length;i++)speed[i]=1.32+spread*pair.texture[i];
  pair.fixed.speed.set(speed);
}

// Deterministic, deliberately composed initial conditions. The random-looking
// variation uses a local seed. No image, noise or target enters subsequent steps.
export function ocean({n=512,scene='tides',strength=1,spread=0.35}={}) {
  const live=sheet(n), fixed=sheet(n);
  const pair={n,scene,strength,live,fixed,uniformPhase:0,texture:new Float32Array(n*n)};
  let seed=0x39f1d10c;
  const rand=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+n*y,u=(x+.5)/n,v=(y+.5)/n;
    const a=rand(), b=rand();
    let phase=0;
    if(scene==='tides'){
      // A warped incoming wave, meeting a shorter circular wave train.
      const d=Math.hypot((u-.71)*1.42,v-.36);
      const s=2.1*Math.sin(7*u+1.9*v)+1.4*Math.sin(9*v-5*u);
      phase=21*v+5*u+3.3*Math.cos(6*u+5*v)+s+1.9*Math.cos(16*d)+.07*(a-.5);
    } else if (scene==='twins') {
      const l=Math.hypot(u-.3,v-.55),r=Math.hypot(u-.7,v-.45);
      phase=24*(l-r)+Math.atan2(v-.55,u-.3)-Math.atan2(v-.45,u-.7);
    } else if(scene==='scatter') phase=TAU*a;
    live.phase[i]=phase;
    pair.texture[i]=scene==='level'?0:0.46*Math.cos(11*u-7*v)+.54*(2*b-1);
    if(x+1<n) live.east[i]=strength;
    if(y+1<n) live.south[i]=strength;
  }
  for(const k of ['phase','east','south'])fixed[k].set(live[k]);
  setSpread(pair,spread);
  return pair;
}

export function advance(pair) {
  if(pair.scene==='level')pair.uniformPhase+=stepSize*1.32;
  integrate(pair.live,true);
  integrate(pair.fixed,false);
}

// Smooth circular brush with compact support. The one-clock instrument
// uses a single exact address. A stroke is applied to both arms before either moves.
export function disturb(pair,index,radius=0,turn=2.45){
  const {live,fixed,n}=pair;
  const col=index%n,row=Math.floor(index/n),r=Math.ceil(radius);
  let changed=0;
  for(let y=Math.max(0,row-r);y<=Math.min(n-1,row+r);y++)
    for(let x=Math.max(0,col-r);x<=Math.min(n-1,col+r);x++){
      const i=x+y*n, d=radius>0?((x-col)**2+(y-row)**2)/(radius*radius):0;
      if(d>=1)continue;
      const amount=turn*(1-d)**2;
      live.phase[i]+=amount;
      fixed.phase[i]+=amount;
      changed++;
    }
  return changed;
}

// Read-only inspection of the outgoing horizontal link, or the inward link
// when the chosen clock lies on the right edge.
export function inspect(f,index){
  const dir=index%f.w===f.w-1?-1:1;
  const other=index+dir;
  const strength=f.east[Math.min(index,other)];
  const gap=wrap(f.phase[other]-f.phase[index]);
  return {index,other,dir,gap,strength,phase:wrap(f.phase[index]),neighbour:wrap(f.phase[other]),
    pull:strength*Math.sin(gap), drift:.65*(response(strength)*Math.cos(gap)-.25*strength)};
}

// Evaluate the current vector field without advancing or using stale scratch
// velocities. Used only for the optional sonification of a selected pair.
export function angularSpeed(f,i) {
  const {w,count,phase,speed,east,south}=f;
  let value=speed[i];
  const add=(q,k)=>{value+=k*Math.sin(phase[q]-phase[i]);};
  if(i%w) add(i-1,east[i-1]);
  if(i%w<w-1) add(i+1,east[i]);
  if(i>=w) add(i-w,south[i-w]);
  if(i<count-w) add(i+w,south[i]);
  return value;
}

// In the uniform scene the untouched field follows the same exact scalar
// Euler trajectory at every site, even as the links change.
export const departed=(angle,reference)=>Math.abs(wrap(angle-reference))>1e-6;
export function departures(pair,f) {
  if(pair.scene!=='level')return null;
  let count=0;
  for(let i=0;i<f.count;i++)if(departed(f.phase[i],pair.uniformPhase))count++;
  return count;
}
