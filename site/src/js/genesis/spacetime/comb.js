import {tau} from './shared.js';

const c=299792458;
const massTime=6.67430e-11*1.98847e30/c**3;
export function kerr(template) {
  const {spin,mass,frequency,tau:damping}=template;
  const m=massTime*mass,v=Math.sqrt(1-spin**2),r=m*(1+v);
  return {corotation:spin/(r*tau),thermal:v/(4*Math.PI*r),
    delay:2000*m*(1+1/v)*Math.log(c*r/1.616255e-35),
    width:1000/(tau*damping),frequency,damping};
}
export const response=(f,q,gamma)=>gamma==='inf'?1:
  Math.exp(-Math.abs(tau*(f-q.corotation))/(2*gamma*q.thermal));

// An independent narrow packet example. The search used actual conditioned
// detector templates. These synthetic samples are never input to that search.
// Each panel uses local time about the n-th impulse, before adding its delay.
export const span=10,resolution=512;
export const sampleIndex=s=>Math.round(resolution*(s.cursor??((s.t/180+.5)%1)));
export const filterMax=fmax=>{
  const step=fmax>260?100:25;
  return Math.ceil(fmax/step)*step;
};
export function searchMax(s,p,group){
  const curve=key=>group.arms[key].curve.at(-1)[0];
  const limit=Math.max(s.amplitude,curve(p.filter),curve(p.filter==='flat'?'thermal':'flat'));
  return Math.ceil(limit*10)*10;
}
export function packets(template,gamma) {
  const q=kerr(template),peaks=[0,0,0,0],waves=peaks.map(()=>new Float64Array(resolution+1));
  const n=512,fmax=q.frequency+6*q.width,df=fmax/n;
  const seconds=q.damping/1000;
  const half=resolution/2;
  for(let i=0;i<n;i++){
    const f=(i+.5)*df,a=Math.exp(-.5*((f-q.frequency)/q.width)**2);
    const r=response(f,q,gamma),weights=[a,a*r,-.5*a*r*r,.25*a*r*r*r];
    const phase=tau*f*seconds*span/half,cos=Math.cos(phase),sin=Math.sin(phase);
    let x=1,y=0;
    for(let j=0;j<4;j++)peaks[j]+=weights[j];
    for(let k=0;k<=half;k++) {
      for(let j=0;j<4;j++)waves[j][half+k]+=x*weights[j];
      const next=x*cos-y*sin;y=x*sin+y*cos;x=next;
    }
  }
  const normal=peaks[0];
  for(let j=0;j<4;j++){
    peaks[j]/=normal;
    for(let k=0;k<=half;k++){
      const x=waves[j][half+k]/normal;
      waves[j][half-k]=waves[j][half+k]=x;
    }
  }
  return {q,peaks,waves,fmax,gamma};
}
