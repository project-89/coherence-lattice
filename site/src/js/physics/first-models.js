import {bondRate} from '../curriculum/clock-model.js';

export const deg=Math.PI/180, tau=2*Math.PI;
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

export function spring([mass,k,amplitude],t) {
  const omega=Math.sqrt(k/mass),phase=omega*t;
  return {omega,phase,amplitude,period:tau/omega,length:9.81*mass/k,
    x:amplitude*Math.cos(phase),speed:-amplitude*omega*Math.sin(phase)};
}
export function globe([latitude,longitude]){
  const lat=latitude*deg,lon=longitude*deg;
  const angle=-Math.sin(lat)*lon;
  return {angle,lon,lat,east:Math.cos(angle),north:Math.sin(angle)};
}
export function spin([z,x],reverse=false) {
  const a=z*deg/2,b=x*deg/2;
  const c=Math.cos(a),s=Math.sin(a),d=Math.cos(b),t=Math.sin(b);
  // q_x q_z applies z first. A fixed-world rotation acts on the left.
  const [w,i,j,k]=[c*d,c*t,(reverse?1:-1)*s*t,s*d];
  return {q:[w,i,j,k],a,axes:[
    [1-2*(j*j+k*k),2*(i*j+k*w),2*(i*k-j*w)],
    [2*(i*j-k*w),1-2*(i*i+k*k),2*(j*k+i*w)],
    [2*(i*k+j*w),2*(j*k-i*w),1-2*(i*i+j*j)]
  ]};
}
export function comparison(p) {
  const reading=p.b-p.zero,turn=p.link+p.zero;
  const gap=reading+turn-p.a;
  return {gap,reading,turn,energy:-p.k*Math.cos(gap)};
}
export function makePair([direction,link,zero]) {
  return {a:0,b:deg*direction,link:deg*link,zero:deg*zero,k:1};
}
export function pairStep(p,dt,adaptive) {
  const {gap}=comparison(p),pull=p.k*Math.sin(gap);
  p.a+=dt*pull;
  p.b-=dt*pull;
  if(adaptive) p.k+=dt*bondRate(p.k,gap);
}
export function ring([pull,spread]) {
  const n=20,series=fn=>Float64Array.from({length:n},(_,i)=>fn(i));
  return {n,k:series(()=>pull),phase:series(i=>1.9*Math.cos(tau*i/n)+.52*Math.sin(17*i)),
    base:series(i=>1.7+spread*Math.sin(i*4.7)),rates:new Float64Array(n)};
}
export function ringStep({n,k,phase,base,rates},dt,adaptive){
  rates.set(base);
  for(let i=0;i<n;i++){
    const j=(i+1)%n,gap=phase[j]-phase[i],pull=k[i]*Math.sin(gap);
    rates[i]+=pull;
    rates[j]-=pull;
    if(adaptive) k[i]+=dt*bondRate(k[i],gap);
  }
  for(let i=0;i<n;i++) phase[i]+=dt*rates[i];
}
export function ringMeasures({n,phase}){
  let x=0,y=0,a=0,b=0,local=0;
  phase.forEach((p,i)=>{
    x+=Math.cos(p)/n; y+=Math.sin(p)/n;
    a+=Math.cos(2*p)/n; b+=Math.sin(2*p)/n;
    local+=Math.cos(p-phase[(i+1)%n])/n;
  });
  return {x,y,local,order:Math.hypot(x,y),pr:2/(1+a*a+b*b)};
}
