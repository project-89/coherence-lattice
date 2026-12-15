/*
 * The open square and every crop, right down to the first pair, obey the
 * same synchronous update. Store east and south bonds once. No wrapping at
 * the field edges. This is the U(1) slice of the matrix oscillator model.
 */
export const TAU = 2 * Math.PI;
export const DT = 0.04;
export const ETA = 0.65;
export const R = 8;
export const wrap = x => x - TAU * Math.floor(x / TAU + .5);
export const rnd = seed => {
  let u = seed >>> 0;
  return () => (u = (Math.imul(u,1664525) + 1013904223) >>> 0) / 4294967296;
};

// I1(k)/I0(k) from the convergent power series. Small arguments only. All
// simulated K remain in [0,4]. An independent full evaluation is used for
// face audits, and a dense linearly interpolated table for the large sheet.
export function exactResponse(k) {
  const q = .25*k*k;
  let i0 = 1, i1 = 1, t = 1;
  for (let j=1; j<=32; j++) {
    t *= q/(j*j);
    i0 += t;
    i1 += t/(j+1);
    if (t < 1e-18) break;
  }
  return .5*k*i1/i0;
}
const RATE = 8192;
const table = Float64Array.from({length:4*RATE+2}, (_,i) => exactResponse(i/RATE));
export function response(k) {
  const a = k*RATE, i = Math.floor(a);
  return table[i]+(a-i)*(table[i+1]-table[i]);
}
export const drift = (k,c) => ETA*(c*exactResponse(k) - 2*k/R);

export function field(w, h, link = 1) {
  const count = w*h;
  const alloc = () => new Float64Array(count);
  const s = {w,h,count, t:0, phase:alloc(), speed:alloc(), east:alloc(), south:alloc(),
    x:alloc(), y:alloc(), dx:alloc()};
  for (let i=0;i<count;i++) {
    if ((i+1)%w !== 0) s.east[i] = link;
    if (i+w < count) s.south[i] = link;
  }
  return s;
}

export function projections(f) {
  for (let i=0;i<f.count;i++) {
    f.x[i]=Math.cos(f.phase[i]);
    f.y[i]=Math.sin(f.phase[i]);
  }
}

export function integrate(f, {fixed=false,dt=DT,slow=false} = {}) {
  const {count,w,phase,speed,dx,x,y,east,south} = f;
  projections(f);
  dx.set(speed);
  for (let axis=0;axis<2;axis++) {
    const stride=axis?w:1, weights=axis?south:east, n=axis?count-w:count;
    for (let i=0;i<n;i++) {
      const k=weights[i];
      if (!k) continue;
      const j=i+stride;
      const pull=k*(x[i]*y[j]-y[i]*x[j]);
      dx[i]+=pull;
      dx[j]-=pull;
      if (fixed) continue;
      const alignment=x[i]*x[j]+y[i]*y[j];
      weights[i]+=dt*ETA*(alignment*(slow?exactResponse(k):response(k)) - .25*k);
    }
  }
  for (let i=0;i<count;i++) phase[i]+=dt*dx[i];
  f.t++;
}

export function observe(f) {
  let x=0,y=0,k=0,alignment=0;
  const {w,count,phase,east,south} = f;
  const edges=2*count-f.w-f.h;
  for (let i=0;i<count;i++) {
    x+=Math.cos(phase[i]); y+=Math.sin(phase[i]);
    k+=east[i]+south[i];
    if ((i+1)%w) alignment+=Math.cos(phase[i]-phase[i+1]);
    if (i+w<count) alignment+=Math.cos(phase[i]-phase[i+w]);
  }
  return {order:Math.min(1,Math.hypot(x,y)/count),
    link:edges?k/edges:null, alignment:edges?alignment/edges:null};
}

export const at = (f,u,v) => Math.min(f.w-1,Math.max(0,Math.floor(u*f.w))) +
  f.w*Math.min(f.h-1,Math.max(0,Math.floor(v*f.h)));

export function pulse(f,u,v,radius,angle) {
  const i=at(f,u,v), col=i%f.w, row=Math.floor(i/f.w), n=Math.ceil(radius);
  for (let j=Math.max(0,row-n);j<=Math.min(f.h-1,row+n);j++)
    for (let l=Math.max(0,col-n);l<=Math.min(f.w-1,col+n);l++) {
      const d=radius?((l-col)**2+(j-row)**2)/(radius*radius):0;
      if (d<1) f.phase[l+j*f.w]+=angle*(1-d)**2;
    }
  return i;
}

// A finite, explicitly lossy contact between different apparatus. No K,
// speed, labels, retinal geometry or hidden timeline travels with a pulse.
export function waveContact(f) {
  return {family:'pulse', order:observe(f).order,
    profile:Array.from({length:32},(_,i) => wrap(f.phase[at(f,(i+.5)/32,.5)])/Math.PI)};
}
export function seedRow(f,carry) {
  if (!carry) return;
  for (let i=0;i<f.w;i++)
    f.phase[i+Math.floor(.5*f.h)*f.w] = Math.PI*carry.profile[Math.floor(32*(i+.5)/f.w)];
}

export function fieldRows(f) {
  const rows = [];
  for(let i=0;i<f.count;i++) rows.push([i%f.w,Math.floor(i/f.w),f.phase[i],f.speed[i],
    (i+1)%f.w?f.east[i]:null,i+f.w<f.count?f.south[i]:null]);
  return {columns:['col','row','phase_rad','natural_frequency','east_K','south_K'],rows};
}
