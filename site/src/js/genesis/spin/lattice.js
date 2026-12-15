// A link on a positive coordinate step i → j carries q_i to U q_i in
// j's coordinates. Its inverse carries q_j back. Each bond is stored once.
import {DT, ETA, rnd, TAU} from '../world/field.js';

const count = 64, stride = [1, 4, 16];
export const positions = Array.from({length:count}, (_,i) => stride.map(d=>Math.floor(i/d)%4));
export const bonds = [];
const outgoing = positions.map(()=>[]);
positions.forEach((pos,i)=>pos.forEach((x,d)=>{
  if(x===3) return;
  outgoing[i][d]=bonds.length;
  bonds.push({i, j:i+stride[d], d});
}));

const one = [1,0,0,0];
const rad = Math.PI/180;
export const mul = ([a,b,c,d],[w,x,y,z]) =>
  [a*w-b*x-c*y-d*z, a*x+b*w+c*z-d*y, a*y-b*z+c*w+d*x, a*z+b*y-c*x+d*w];
export const inv = ([w,x,y,z]) => [w,-x,-y,-z];
const unit = q => {const n=Math.hypot(...q); return q.map(x=>x/n);};
const phase = a => [Math.cos(a),Math.sin(a),0,0];
export const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];

// I₂(2K)/I₁(2K), cancelling a common K analytically, including K=0.
// t_j = K^(2j) / (j! (j+1)!). For K ≤ 3 the tail is below Float64 precision.
export function response(k) {
  let denominator=1, numerator=.5, t=1;
  for(let j=1;j<=24;j++){
    t*=k*k/(j*(j+1));
    denominator+=t;
    numerator+=t/(j+2);
    if(t<1e-18) break;
  }
  return k*numerator/denominator;
}

export function turns(turn, axes, swap) {
  const h=turn*rad/2, a=axes*rad/2;
  const w=Math.cos(h), x=Math.sin(h)*Math.cos(a), y=Math.sin(h)*Math.sin(a)*(swap?-1:1);
  return [[w,x,y,0],[w,x,-y,0],one];
}

function connect(s,p) {
  const U=turns(p.turn,p.axes,s.swap);
  s.U=bonds.map(({i,j,d})=>mul(s.frame[j],mul(U[d],inv(s.frame[i]))));
}

export function face(selected) {
  const [x,y]=positions[selected];
  const a=selected-Number(x===3)-4*Number(y===3);
  return [a,a+1,a+5,a+4];
}

// Compose the actual four links. Only the two open transports need a
// reference frame for display. W is half the trace of the closed loop.
export function routes(s) {
  const [a,b,c,d]=face(s.selected);
  const path=(via,first,last)=>mul(s.U[outgoing[via][last]],s.U[outgoing[a][first]]);
  const P=path(b,0,1), Q=path(d,1,0);
  const reference=T=>mul(inv(s.frame[c]),mul(T,s.frame[a]));
  const H=mul(inv(Q),P);
  return {P:reference(P), Q:reference(Q), W:H[0],
    gap:Math.hypot(...P.map((v,j)=>v-Q[j])),
    angle:2*Math.atan2(Math.hypot(H[1],H[2],H[3]),Math.abs(H[0]))/rad};
}

export function init(p,seed,carry) {
  const random=rnd(seed);
  const q=positions.map((_,i)=>{
    const a=TAU*(random()-.5);
    return phase(carry && i>=16 && i<48 ? Math.PI*carry.profile[i-16] : a);
  });
  const omega=positions.map(()=>.46+.62*random());
  const K=Array(bonds.length).fill(1.2);
  const s={live:{q,K},fixed:{q:q.map(v=>v.slice()),K:K.slice()},frame:positions.map(()=>one.slice()),
    omega,seed,selected:53,swap:false,changed:false,error:0};
  connect(s,p);
  return s;
}

function advance({q,K},{U,omega},fixed) {
  const velocity=omega.map(w=>[w,0,0]);
  for(let e=0;e<bonds.length;e++){
    const {i,j}=bonds[e], k=K[e];
    // Relative rotor in body coordinates. The reverse rotor is its
    // conjugate, so the two imaginary torques are equal and opposite.
    const v=mul(inv(mul(U[e],q[i])),q[j]);
    for(let d=0;d<3;d++){
      const pull=k*v[d+1];
      velocity[i][d]+=pull;
      velocity[j][d]-=pull;
    }
    if(!fixed) K[e]+=DT*ETA*(v[0]*response(k)-k/3);
  }
  // Exponential Euler on S³. A one-axis velocity exactly recovers a
  // scalar angle increment. Never identify +q with −q.
  for(let i=0;i<count;i++){
    const [x,y,z]=velocity[i];
    const a=DT*Math.hypot(x,y,z), f=a===0 ? DT : DT*Math.sin(a)/a;
    q[i]=unit(mul(q[i],[Math.cos(a),f*x,f*y,f*z]));
  }
}

export function step(s) {
  advance(s.live,s,false);
  advance(s.fixed,s,true);
}

export function alignment(s,{q},e) {
  const {i,j}=bonds[e];
  return dot(mul(s.U[e],q[i]),q[j]);
}

function reframe(s) {
  const before=routes(s).W;
  const random=rnd(s.seed^0x17958d);
  // The new chart is deterministic, so a second press restores the original.
  const g=s.frame.map(old=>s.changed ? inv(old) : unit(Array.from({length:4},()=>random()-.5)));
  const arms=[s.live,s.fixed];
  const old=arms.map(arm=>bonds.map((_,e)=>alignment(s,arm,e)));
  for(const arm of arms) arm.q=arm.q.map((q,i)=>unit(mul(g[i],q)));
  s.U=s.U.map((u,e)=>{
    const {i,j}=bonds[e];
    return unit(mul(g[j],mul(u,inv(g[i]))));
  });
  s.changed=!s.changed;
  s.frame=s.changed ? g : positions.map(()=>one.slice());
  s.error=Math.abs(routes(s).W-before);
  for(const [i,arm] of arms.entries()){
    old[i].forEach((c,e)=>{s.error=Math.max(s.error,Math.abs(c-alignment(s,arm,e)));});
  }
}

export function event(s,p,e) {
  if(e.id==='frame') return reframe(s);
  if(e.id==='swap'||(e.id==='point' && e.y<.5)) {
    s.swap=!s.swap;
    connect(s,p);
  } else if(e.id==='param' && (e.key==='turn'||e.key==='axes')) {
    connect(s,p);
  } else if(e.id==='point'||e.id==='kick'){
    if(e.id==='point') s.selected=Math.min(count-1,Math.floor(count*e.x));
    const i=s.selected;
    for(const {q} of [s.live,s.fixed]) q[i]=unit(mul(q[i],phase(p.kick*rad)));
  }
}

export function measure(s) {
  const {W,gap,angle}=routes(s);
  const mean=arm=>bonds.reduce((sum,_,e)=>sum+alignment(s,arm,e),0)/bonds.length;
  return {gap,W,link:s.live.K.reduce((a,b)=>a+b,0)/bonds.length,
    angle,live:mean(s.live),frozen:mean(s.fixed),error:s.error};
}

export function contact(s) {
  let x=0,y=0;
  const profile=s.live.q.slice(16,48).map((q,j)=>{
    const [a,b,c,d]=mul(inv(s.frame[j+16]),q);
    const t=Math.hypot(a,b)>1e-12 ? Math.atan2(b,a) : Math.atan2(d,c);
    x+=Math.cos(t); y+=Math.sin(t);
    return t/Math.PI;
  });
  return {family:'pulse',profile,order:Math.min(1,Math.hypot(x,y)/32)};
}

export function rows(s) {
  const components=prefix=>['real','i','j','k'].map(x=>prefix+'_'+x);
  return {columns:['from','to','axis',...components('U'),'K_live','c_live','K_fixed','c_fixed',
    ...components('q_from_live'),...components('q_to_live'),...components('q_from_fixed'),...components('q_to_fixed')],
    rows:bonds.map(({i,j,d},e)=>[i,j,'xyz'[d],...s.U[e],s.live.K[e],alignment(s,s.live,e),
      s.fixed.K[e],alignment(s,s.fixed,e),...s.live.q[i],...s.live.q[j],...s.fixed.q[i],...s.fixed.q[j]])};
}
