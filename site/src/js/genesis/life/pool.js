// A periodic field of clocks. The swimmers have no access to one another,
// positions of wave sources, or the scores. The shared field is their only bus.
import {DT, ETA, TAU, field, projections, response, rnd, seedRow, wrap} from '../world/field.js';

export const W = 64, H = 40, TRAIL = 156, WAKE_RADIUS = 3.8;
export const period = (x, n) => x - n * Math.floor(x / n);
export const short = (x, n) => x - n * Math.floor(x / n + .5);
const linkStep = (k,c) => k + DT * ETA * (c * response(k) - .25*k);
const count = W * H;

// Positions are measured from the top left corner. Site (i,j) lives at
// (i+1/2,j+1/2). Both seams wrap, including the pulse and the two feelers.
const east = Int32Array.from({length:count},(_,i) => i%W===W-1 ? i+1-W : i+1);
const south = Int32Array.from({length:count},(_,i) => (i+W)%count);
function water(seed,carry) {
  const f = field(W,H), draw = rnd(seed);
  f.east.fill(1); f.south.fill(1);
  const a = TAU * draw(), b = TAU * draw();
  for(let i=0;i<count;i++) {
    const x = TAU*(i%W+.5)/W, y = TAU*(Math.floor(i/W)+.5)/H;
    f.phase[i] = wrap(2*x+y + 1.7*Math.sin(x+y+a) + 1.4*Math.cos(2*y-x+b)
      + .87*Math.sin(3*x+2*y) + .76*Math.cos(3*y-2*x) + .08*(draw()-.5));
    f.speed[i] = .55*Math.sin(x+2*y+b) + .37*Math.cos(2*x-y+a)
      + .23*Math.cos(3*y-3*x) + .15*(draw()-.5);
  }
  seedRow(f,carry);
  return f;
}

function swimmer(i, draw) {
  // Jittered sites keep the first frame legible. Positions are unrestricted
  // afterwards. The first body has the same dynamics as its neighbours.
  const col = i%4, row = Math.floor(i/4);
  const x = W*(.5+col+.46*(draw()-.5))/4, y = H*(.5+row+.44*(draw()-.5))/3;
  const heart = wrap(TAU*draw());
  return {x,y,yaw:wrap(draw()*TAU), radius:.78+.46*draw(), free:1.94+.44*draw(),
    left:wrap(heart+.8*(draw()-.5)), right:wrap(heart+.8*(draw()-.5)), heart,
    kl:.8, kr:.8, pulses:0, last:-1000, wx:x, wy:y,
    trailX:new Float64Array(TRAIL).fill(x), trailY:new Float64Array(TRAIL).fill(y)};
}

export function makePool(p,seed,carry) {
  const draw=rnd(seed ^ 0x51a7e5);
  const group=Array.from({length:12},(_,i)=>swimmer(i,draw));
  const bodies=p.alone?[group[5]]:group;
  const live={f:water(seed,carry),bodies};
  const selected=p.alone?0:5;
  return {live,twin:structuredClone(live),t:0,split:0,selected,focus:selected,drop:null,carried:!!carry};
}

// Smooth finite kick at a continuous location. The compact support fits well
// within a period, so no grid site gets counted twice.
export function kick(f,x,y,r,angle) {
  for(let row=Math.ceil(y-r-.5);row<=y+r-.5;row++)
    for(let col=Math.ceil(x-r-.5);col<=x+r-.5;col++){
      const d=((col+.5-x)**2+(row+.5-y)**2)/(r*r);
      if(d>=1) continue;
      const i=period(col,W)+W*period(row,H);
      f.phase[i]=wrap(f.phase[i]+angle*(1-d)**2);
    }
}

export function feeler(b,side) {
  const c=Math.cos(b.yaw)*b.radius, s=Math.sin(b.yaw)*b.radius;
  return [b.x+1.65*c-side*1.52*s,b.y+1.65*s+side*1.52*c];
}

// Interpolate unit vectors, not angles. An ambiguous pair of opposite hands
// should exert little torque and never create a discontinuity at ±pi.
export function localWater(f,x,y,projected=false) {
  x-=.5; y-=.5;
  const col=Math.floor(x), row=Math.floor(y);
  const u=x-col, v=y-row, a=period(col,W)+W*period(row,H);
  const b=east[a], c=south[a], d=east[c];
  // f.x and f.y cache the previous time slice during integration. Public
  // probes and close-up dials must read the current phases after all kicks.
  const blend=(z,fn)=>{
    const at=projected?i=>z[i]:i=>fn(f.phase[i]);
    return (1-v)*((1-u)*at(a)+u*at(b))+v*((1-u)*at(c)+u*at(d));
  };
  return [blend(f.x,Math.cos),blend(f.y,Math.sin)];
}
export function sample(f,x,y,angle) {
  const [u,v]=localWater(f,x,y,true);
  return v*Math.cos(angle)-u*Math.sin(angle);
}
export function senseAt(f,b,side) {
  const [u,v]=localWater(f,...feeler(b,side));
  const a=side<0?b.left:b.right;
  return v*Math.cos(a)-u*Math.sin(a);
}

export function wave(f,spread) {
  projections(f);
  for(let i=0;i<count;i++) f.dx[i]=1.23+spread*f.speed[i];
  for(const [next,K] of [[east,f.east],[south,f.south]]) {
    for(let i=0;i<count;i++) {
      const j=next[i], k=K[i];
      const pull=k*(f.x[i]*f.y[j]-f.y[i]*f.x[j]);
      f.dx[i]+=pull;
      f.dx[j]-=pull;
      K[i]=linkStep(k,f.x[i]*f.x[j]+f.y[i]*f.y[j]);
    }
  }
  for(let i=0;i<count;i++) f.phase[i]=wrap(f.phase[i]+DT*f.dx[i]);
  f.t++;
}

export const turn = (b,p) => p.steer*Math.sin(b.right-b.left);
export const speed = b => 3.5+.95*Math.cos(b.heart);

function swim(f,b,p,mode) {
  // The old projections still sit in f.x and f.y. Every body hears exactly
  // that slice even if an earlier visitor already kicked next tick's water.
  const {left:L,right:R,heart:C,yaw,kl,kr}=b;
  const sense=mode==='blind'?0:p.sense;
  const sl=sense*sample(f,...feeler(b,-1),L), sr=sense*sample(f,...feeler(b,1),R);
  const pl=.2*kl*Math.sin(C-L), pr=.2*kr*Math.sin(C-R);
  const next=C+DT*(b.free-pl-pr);
  const v=DT*speed(b);
  b.yaw=wrap(yaw+DT*turn(b,p));
  b.x=period(b.x+v*Math.cos(yaw),W);
  b.y=period(b.y+v*Math.sin(yaw),H);
  b.trailX[f.t%TRAIL]=b.x;
  b.trailY[f.t%TRAIL]=b.y;
  b.left=wrap(L+DT*(b.free+sl+pl));
  b.right=wrap(R+DT*(b.free+sr+pr));
  b.heart=wrap(next);
  if(mode!=='fixed') {
    b.kl=linkStep(kl,Math.cos(C-L));
    b.kr=linkStep(kr,Math.cos(C-R));
  }
  // The centre turns strictly forward (minimum intrinsic rate 1.94, maximum
  // opposing pull 1.6). Crossing +pi is a single, well-defined event.
  if(next>=Math.PI && mode!=='quiet' && p.wake>0) {
    b.last=f.t;
    b.wx=period(b.x-1.15*b.radius*Math.cos(b.yaw),W);
    b.wy=period(b.y-1.15*b.radius*Math.sin(b.yaw),H);
    kick(f,b.wx,b.wy,WAKE_RADIUS,p.wake);
    b.pulses++;
  }
}

export function advance(pool,p,mode='same',focus=0) {
  wave(pool.f,p.spread);
  for(const [i,b] of pool.bodies.entries()) {
    const cut=mode==='others' && i!==focus;
    swim(pool.f,b,p,cut?'quiet':mode);
  }
}

export function stepPool(s,p) {
  advance(s.live,p);
  advance(s.twin,p,p.control,s.focus);
  s.t++;
}

export function poolEvent(s,p,e) {
  if(e.id==='match'||(e.id==='param'&&e.key==='control')) {
    s.twin=structuredClone(s.live);
    s.split=s.t;
    s.focus=s.selected;
    return;
  }
  if(e.id!=='stir'&&e.id!=='point') return;
  if(e.id==='point' && p.inspect) {
    let d=Infinity;
    const pool=e.view==='twin'?s.twin:s.live;
    pool.bodies.forEach((b,i)=>{
      const d2=short(b.x-e.x*W,W)**2+short(b.y-e.y*H,H)**2;
      if(d2<d){s.selected=i;d=d2;}
    });
    return;
  }
  const [x,y]=e.id==='point'?[e.x*W,e.y*H]:feeler(s.live.bodies[s.selected],-1);
  s.drop={x:period(x,W),y:period(y,H),tick:s.t};
  // Intervene at the SAME world location, even when the two have separated.
  for(const pool of [s.live,s.twin])kick(pool.f,x,y,4,2.7);
}

export function readPool(s,p) {
  const {live,twin,selected}=s;
  let distance=0, focusGap=0, field=0, links=0, total=0, bodyLinks=0;
  for(let i=0;i<live.bodies.length;i++) {
    const a=live.bodies[i],b=twin.bodies[i];
    const gap=Math.hypot(short(a.x-b.x,W),short(a.y-b.y,H));
    distance+=gap;
    if(i===s.focus)focusGap=gap;
    total+=a.pulses;
    bodyLinks+=a.kl+a.kr;
  }
  for(let i=0;i<count;i++) {
    field+=wrap(live.f.phase[i]-twin.f.phase[i])**2;
    links+=live.f.east[i]+live.f.south[i];
  }
  const b=live.bodies[selected];
  return {distance:distance/live.bodies.length,field:Math.sqrt(field/count),focusGap,total,
    turn:turn(b,p),pace:speed(b),left:p.sense*senseAt(live.f,b,-1),right:p.sense*senseAt(live.f,b,1),
    bodyLinks:bodyLinks/(live.bodies.length*2),
    links:links/(2*count),elapsed:s.t-s.split};
}

export function poolRows(s,p) {
  const rows=[];
  for(const key of ['live','twin']) {
    const {bodies,f}=s[key];
    for(let i=0;i<count;i++)rows.push([key,'water',i,i%W+.5,Math.floor(i/W)+.5,
      f.phase[i],1.23+p.spread*f.speed[i],f.east[i],f.south[i],null,null,null,null,null,null,null]);
    bodies.forEach((b,i)=>rows.push([key,'swimmer',i,b.x,b.y,b.heart,b.free,b.kl,b.kr,
      b.left,b.right,b.yaw,b.pulses,turn(b,p),speed(b),b.radius]));
  }
  return {columns:['pool','kind','index','x','y','phase_rad','free_rate','east_or_left_K',
    'south_or_right_K','left_rad','right_rad','heading_rad','pulses','turn_rate','speed','size'],rows};
}
