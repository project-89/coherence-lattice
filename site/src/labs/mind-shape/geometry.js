// Two exact teaching examples. No participant data and no fitted parameters.
// Angles are in radians. Time in the first example is dimensionless.
export const TAU = 2*Math.PI;
export const DAMPING = 0.38;
export const RATE = TAU / 3.2;
export const DURATION = 4;
export const PUSH = 2.15;

// A = -γ I + hand ω J, where J rotates vectors by +90°. Isotropic diffusion
// Q = 2γ I keeps the stationary covariance at I for either sign. A translated
// stationary cloud therefore has an unchanged spread and this exact mean.
export function response(time, hand, direction = 0) {
  const a = direction + hand * RATE * time;
  const length = PUSH * Math.exp(-DAMPING * time);
  return [length*Math.cos(a), length*Math.sin(a)];
}

// Deterministic Gaussian quantiles. Fourfold symmetry gives zero sample mean
// and scalar covariance. Normalize its diagonal to one. Points draw a density,
// never individual noisy paths or measurements of a brain.
export function cloud(groups = 480) {
  const samples = [];
  let square = 0;
  // Sample the angle separately so ordered radii do not draw a spiral.
  let seed = 0x91b42d;
  for(let i=0;i<groups;i++) {
    const r = Math.sqrt(-2*Math.log((i+.5)/groups));
    seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
    const a = (seed / 2**32) * Math.PI/2;
    const x=r*Math.cos(a),y=r*Math.sin(a);
    samples.push([x,y],[-y,x],[-x,-y],[y,-x]);
    square+=2*r*r;
  }
  const scale=Math.sqrt(samples.length/square);
  return samples.map(([x,y])=>[x*scale,y*scale]);
}

const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const mix=(a,b,u,v)=>a.map((x,i)=>u*x+v*b[i]);
const east=a=>[-Math.sin(a),Math.cos(a),0];
const north=(a,b)=>[-Math.cos(a)*Math.sin(b),-Math.sin(a)*Math.sin(b),Math.cos(b)];
export const sphere=(a,b)=>[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];

// A → B follows the equator, B → N and N → A are meridians. East and
// north form a parallel frame along each of these great-circle segments.
// At the pole, E(width) = cos(width) E(0) + sin(width) N(0, π/2).
// For the reverse path start with the same east-pointing vector at A,
// by undoing the final rotation in the oriented parallel frame.
export function globeFrame(progress,width,reverse=false) {
  const u=3*(reverse ? 1-progress : progress);
  const longitude = u<1 ? u*width : u<2 ? width : 0;
  const latitude = u<1 ? 0 : Math.PI/2*(u<2 ? u-1 : 3-u);
  const p=sphere(longitude,latitude);
  let v=u<2 ? east(longitude) : mix(east(0),north(0,latitude),Math.cos(width),Math.sin(width));
  if (reverse) v=mix(v,cross(p,v),Math.cos(width),-Math.sin(width));
  return {p,v};
}
export function flatFrame(progress,width,reverse=false) {
  const w=Math.sin(width/2);
  const points=[[-w,-.53,0],[w,-.53,0],[0,.68,0],[-w,-.53,0]];
  const u=3*(reverse ? 1-progress : progress),i=Math.min(2,Math.floor(u));
  return {p:mix(points[i],points[i+1],1-(u-i),u-i),v:[1,0,0]};
}

// A direction can only be compared to the start in the same tangent space.
export function returnedAngle(frame,width,reverse) {
  const {p,v:a}=frame(0,width,reverse);
  const {v:b}=frame(1,width,reverse);
  const dot=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0);
  const normal=frame===flatFrame ? [0,0,1] : p;
  return Math.atan2(dot(normal,cross(a,b)),dot(a,b));
}

export function camera(width) {
  const yaw=width/2, tilt=.55;
  const h=east(yaw),v=north(yaw,tilt),z=sphere(yaw,tilt);
  return ([a,b,c])=>[h,v,z].map(axis=>axis[0]*a+axis[1]*b+axis[2]*c);
}
