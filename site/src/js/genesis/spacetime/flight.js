import {shape} from './distance.js';
import {chart,clamp,ground,label,line,light,dot,paper,ice,gold,dim,ink} from './shared.js';

// Flat FLRW, comoving observer at our origin today. D is the proper
// distance along a constant cosmic-time slice in units of c/H0. Differentiating
// the past light cone gives dD/d(H0 t) = E(z) D - 1 along its incoming ray.
export function photon(z,p) {
  const {DM,DH,lookback}=shape(z,p);
  const D=DM/(1+z);
  return {z,lookback,D,DH,drift:D/DH-1};
}
export function route(redshift,p) {
  const n=240;
  const path=Array.from({length:n+1},(_,i)=>photon(redshift*(1-i/n),p));
  const duration=path[0].lookback;
  let peak=path[0];
  if(peak.drift>0){
    let a=0,b=redshift;
    for(let i=0;i<40;i++){
      peak=photon((a+b)*.5,p);
      if(peak.drift>0)b=peak.z;
      else a=peak.z;
    }
  }
  return {path,duration,peak};
}
export function launch(s,p){
  s.route=route(s.fit.bins[s.index].z,p);
  s.launch=s.t;s.held=null;
}
export function flight(s,p) {
  const {path,duration}=s.route;
  const position=s.held??(((s.t-s.launch)%301)/300);
  const goal=(1-position)*duration;
  // Locate the bracketing interval on the precomputed light cone. Refine
  // redshift by a Newton step using d(lookback)/dz = 1/((1+z) E(z)).
  let a=0,b=path.length-1;
  while(b-a>1){
    const m=(a+b)>>1;
    if(path[m].lookback>goal)a=m;
    else b=m;
  }
  const u=path[a],v=path[b];
  const z=u.z+(v.z-u.z)*(u.lookback-goal)/(u.lookback-v.lookback);
  const estimate=photon(z,p);
  const refined=z+(goal-estimate.lookback)*(1+z)/estimate.DH;
  return {...photon(clamp(refined,v.z,u.z),p),elapsed:duration-goal};
}
function ticks(max,count=5){
  const step=Math.ceil(100*max/count)/100;
  return Array.from({length:count+1},(_,i)=>+(i*step).toFixed(2)).filter(t=>t<=max);
}
export function drawFlight(c,s,p,{width:w,height:h}) {
  const {path,duration,peak}=s.route,at=flight(s,p);
  const yMax=1.23*peak.D;
  ground(c,w,h,s.seed);
  const b=chart(c,w,h,{xMax:duration,yMax,xTicks:ticks(duration),yTicks:ticks(yMax),
    xtitle:'Time since emission (1 / H₀)',ytitle:'Separation (c / H₀)'});
  const {x,y,x0,x1,y0,y1,fs}=b;
  const pos=q=>[x(duration-q.lookback),y(q.D)];
  const tint=v=>v>0?gold:ice;
  const turning=Math.abs(at.drift)<5e-8;
  const motion=turning?'0.000 c':(at.drift>=0?'+':'')+at.drift.toFixed(3)+' c';
  label(c,x1,y0-(fs===10?17:27),'Drift   '+motion,tint(at.drift),fs,'right');
  const slope=q=>q*(y0-y1)*duration/((x1-x0)*yMax);
  const scale=clamp((x1-x0)/75,3.6,8);
  c.save();
  c.beginPath();c.rect(x0,y0,x1-x0,y1-y0);c.clip();
  // The little strokes show the local direction of an inward photon at
  // that epoch and separation. The dashed line is the zero-drift locus.
  const nx=fs===10?17:31,ny=fs===10?9:17;
  for(let i=0;i<nx;i++){
    const u=(i+.5)/nx;
    const {DH}=flight({...s,held:u},p);
    const xx=x(u*duration);
    for(let j=0;j<ny;j++){
      const d=(j+.5)*yMax/ny,yy=y(d),v=d/DH-1;
      const a=slope(v),dx=scale/Math.hypot(1,a),dy=dx*a;
      line(c,[[xx-dx,yy-dy],[xx+dx,yy+dy]],tint(v)+'45',1.1);
    }
  }
  c.setLineDash([3,5]);
  line(c,path.map(q=>[x(duration-q.lookback),y(q.DH)]),gold+'a5',1.3);
  c.setLineDash([]);
  const points=path.map(pos);
  line(c,points,ice+'12',16);line(c,points,ice+'2b',7);line(c,points,ice+'ae',1.6);
  if(peak.z<path[0].z){
    const early=path.filter(q=>q.z>peak.z).map(pos);
    early.push(pos(peak));
    line(c,early,gold+'25',9);line(c,early,gold,1.9);
  }
  const selected=pos(at);
  const lit=path.filter(q=>q.z>at.z).map(pos);
  lit.push(selected);
  line(c,lit,paper,1.5);
  const [px,py]=selected,angle=slope(at.drift),dx=5*scale/Math.hypot(1,angle);
  line(c,[[px-dx,py-dx*angle],[px+dx,py+dx*angle]],paper,1.25);
  line(c,[[px,py],[px,y1]],paper+'75');
  c.restore();
  for(const q of [path[0],path.at(-1)]){
    dot(c,...pos(q),4.3,ink);dot(c,...pos(q),3.3,paper,1.25);
  }
  if(peak.z<path[0].z){
    const [xx,yy]=pos(peak);
    dot(c,xx,yy,5.4,gold,1.1);
    label(c,xx,yy-14,'Turn',gold,fs);
  }
  light(c,px,py,4.3,tint(at.drift));
  const short=fs===10;
  label(c,x1-6,y0+17,'z = '+at.z.toFixed(3),dim,fs,'right');
  label(c,x1-6,y0+(short?32:37),turning?'At turn':at.drift>0?'Growing':'Shrinking',tint(at.drift),fs,'right');
  return b;
}
