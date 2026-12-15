import {cap} from '../matter/physics.js';

// The local molecular density has cylindrical symmetry. Store one physical
// meridian, resolved in a₀, and evaluate every 3D ray at (z, hypot(u,v)).
// The third texture dimension is a single layer to use the shared R16F
// linear sampler. No projected column or image enters this calculation.
export const Z_MAX=8.5, R_MAX=4, RAY_RADIUS=3.35;

export function fieldSampler(density,perBohr) {
  const w=2*Z_MAX*perBohr+1, h=R_MAX*perBohr+1, n=density.n;
  const radial=new Float64Array(n*h);
  for(let j=0;j<h;j++) radial.set(density.radial(j/perBohr),j*n);
  // Alternating buffers allow the shared WebGL renderer to skip uploading
  // unchanged textures when only the camera or the chosen level changes.
  const buffers=[new Float32Array(w*h),new Float32Array(w*h)];
  let current,previous;
  return function field(x) {
    if(previous && x.every((p,i)=>p===previous[i])) return current;
    const data=buffers[Number(current?.data===buffers[0])];
    const {axial}=density.section(x);
    for(let i=0;i<w;i++) {
      const a=axial(i/perBohr-Z_MAX);
      for(let j=0;j<h;j++) {
        let rho=0;
        const k=j*n;
        for(let l=0;l<n;l++) rho+=a[l]*radial[k+l];
        data[i+j*w]=Math.max(0,rho);
      }
    }
    previous=[...x];
    current={name:'molecule',w,h,depth:1,data,perBohr};
    return current;
  };
}

export function interpolate(grid,z,r) {
  const {w,h,data,perBohr}=grid;
  if(Math.abs(z)>Z_MAX || r>R_MAX) return 0;
  const u=(z+Z_MAX)*perBohr, v=Math.abs(r)*perBohr;
  const i=Math.min(w-2,Math.floor(u)), j=Math.min(h-2,Math.floor(v));
  const k=j*w+i, a=u-i, b=v-j;
  return (1-b)*((1-a)*data[k]+a*data[k+1])+b*((1-a)*data[k+w]+a*data[k+w+1]);
}

// Orthographic camera. Keep the centre of mass fixed at the default zoom.
// At high magnification the middle H moves into the centre of the viewport.
export function viewOf(x,{width:w,height:h,zoom=1,yaw=0,pitch=0}) {
  const turn=yaw+.48, tilt=pitch+.25+.81*cap((1.45-w/h)/.9);
  const axis=[Math.cos(turn)*Math.cos(tilt),Math.sin(tilt),Math.sin(turn)*Math.cos(tilt)];
  const k=zoom*Math.min(w/(9.1*Math.abs(axis[0])+3.3),h/(8.6*Math.abs(axis[1])+4));
  const focus=cap((zoom-1)/1.45)*x[1];
  const cx=w*.5-k*focus*axis[0], cy=h*.5+k*focus*axis[1];
  return {axis,k,cx,cy,w,h,focus};
}

export function rayPoint(view,u,v,t) {
  const {axis}=view;
  const z=u*axis[0]+v*axis[1]+t*axis[2];
  const r=Math.sqrt(Math.max(0,u*u+v*v+t*t-z*z));
  return {z,r};
}

// A tap records the maximum local density on the viewing ray at the instant
// of selection. Store its laboratory coordinates, never a camera-dependent
// pixel. Axial symmetry means that the entire equivalent ring is a valid hit.
export function probeRay(section,view,x,y) {
  const {k,cx,cy,w,h}=view;
  const u=(x*w-cx)/k, v=(cy-y*h)/k;
  const at=t=>{
    const {z,r}=rayPoint(view,u,v,t);
    return Math.abs(z)>Z_MAX || r>R_MAX ? 0 : section.sample(z,r);
  };
  // A nearly end-on ray can encounter all three cores. Refine every
  // candidate peak so a small shift in sampling cannot select its neighbour.
  let top=0, peak=0, previous=0, middle=at(-8);
  for(let i=-80;i<=80;i++) {
    const next=at((i+1)/10);
    if(middle>=.0002 && middle>=previous && middle>=next) {
      let lo=(i-1)/10, hi=(i+1)/10;
      for(let j=0;j<24;j++) {
        const d=(hi-lo)/3;
        if(at(lo+d)>at(hi-d)) hi-=d;
        else lo+=d;
      }
      const t=(lo+hi)/2, rho=at(t);
      if(rho>peak) {peak=rho;top=t;}
    }
    previous=middle;
    middle=next;
  }
  if(!peak) return null;
  const {z,r}=rayPoint(view,u,v,top);
  return {x:cap(.5+z/(2*Z_MAX)),y:cap(r/R_MAX)};
}
