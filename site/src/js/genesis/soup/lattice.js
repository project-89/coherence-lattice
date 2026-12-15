// A second implementation of the LP-093 zero-temperature problem. Energy is
// evaluated in ambient R⁴ chord coordinates. The projection to a tangent plane
// comes AFTER differentiating the full sum of squared parallelogram areas.
import {exactResponse,rnd,TAU} from '../world/field.js';
import {spinResponse} from '../scale/recovery.js';

export const L=16,N=L**3, STEP=.015, HOLD=440, END=580, LAST=175;
export const index=(x,y,z)=>((x&15)<<8)|((y&15)<<4)|(z&15);
export const point=i=>[i>>8,(i>>4)&15,i&15];
export const array=n=>new Float64Array(n);
export const dot=(q,i,j)=>q[i]*q[j]+q[i+1]*q[j+1]+q[i+2]*q[j+2]+q[i+3]*q[j+3];
export const neighbours=new Uint16Array(6*N);
// Forward, backward on x, y, z. Positive edges occur once in the K array.
for(let i=0;i<N;i++){
  const [x,y,z]=point(i);
  neighbours.set([index(x+1,y,z),index(x-1,y,z),index(x,y+1,z),index(x,y-1,z),
    index(x,y,z+1),index(x,y,z-1)],6*i);
}

// R₊(k)/k, including the analytic origin. Tabulate the two small-argument
// series and the primitive of 1/(3R₊/k) separately. Interpolate with the
// four nearest bracketing samples. H = 1/2048, r_eff = 6 throughout.
export const ratio=k=>k===0?.5:(exactResponse(k)+2*spinResponse(k))/(3*k);
const scale=2048,h=1/scale;
const response=array(3*scale+5),phi=array(response.length);
for(let j=1;j<response.length;j++){
  const x=(j-1)*h;
  response[j]=ratio(x);
  if(j>1)phi[j]=phi[j-1]+h*(1/response[j-1]+4/ratio(x-h*.5)+1/response[j])/18;
}
response[0]=response[2]; phi[0]=-phi[2];
function interp(table,k) {
  const x=k*scale,i=Math.floor(x),t=x-i;
  const left=table[i],a=table[i+1],b=table[i+2],right=table[i+3];
  return a+t*(b-a+(t-1)/6*((2-t)*(left-2*a+b)+(1+t)*(a-2*b+right)));
}
export const law=k=>interp(response,k);
export const potential=k=>interp(phi,k);
export const stepLink=(k,c,dt)=>{
  const f=dt*.5;
  const mid=k*Math.exp(.5*f*(c*law(k)-1/3));
  return k*Math.exp(f*(c*law(mid)-1/3));
};

function chords(q,w,g) {
  let sum=0;
  // At each vertex form every pair of signed *orthogonal* lattice
  // directions. A given corner belongs to two of the eight octants.
  for(let i=0;i<N;i++){
    const m=4*i;
    for(let a=0;a<4;a++){
      const j=4*neighbours[6*i+a];
      const u=q[j]-q[m],v=q[j+1]-q[m+1],r=q[j+2]-q[m+2],s=q[j+3]-q[m+3];
      const aa=u*u+v*v+r*r+s*s;
      for(let b=(a|1)+1;b<6;b++){
        const l=4*neighbours[6*i+b];
        const x=q[l]-q[m],y=q[l+1]-q[m+1],z=q[l+2]-q[m+2],t=q[l+3]-q[m+3];
        const bb=x*x+y*y+z*z+t*t;
        const ab=u*x+v*y+r*z+s*t;
        sum+=aa*bb-ab*ab;
        if(!g)continue;
        // Chain rule through (q_j-q_i, q_l-q_i). Opposite reactions at i.
        for(let c=0;c<4;c++){
          const d=q[j+c]-q[m+c],e=q[l+c]-q[m+c];
          const dj=2*w*(bb*d-ab*e),dl=2*w*(aa*e-ab*d);
          g[j+c]+=dj;
          g[l+c]+=dl;
          g[m+c]-=dj+dl;
        }
      }
    }
  }
  return sum*w;
}

// The scratch buffers have no initial conditions and never leave this module.
// Both trials, direct energy probes and restores can use them in any order.
export const scratch=()=>({du:array(2*N),dq:array(4*N),align:array(3*N)});
const tmp=scratch();
const trial={u:array(2*N),q:array(4*N),k:array(3*N)};
export function energy({u,q,k},params,g=null) {
  const {zero,weight}=params;
  if(g){g.du.fill(0);g.dq.fill(0);}
  let bonds=0;
  for(let e=0;e<3*N;e++){
    const i=Math.floor(e/3),j=neighbours[2*e];
    const c=(u[2*i]*u[2*j]+u[2*i+1]*u[2*j+1]+2*dot(q,4*i,4*j))/3;
    const K=k[e];
    bonds+=potential(K)-K*c-zero;
    if(!g)continue;
    g.align[e]=c;
    const f=K/3;
    for(let a=0;a<2;a++){
      g.du[2*i+a]-=f*u[2*j+a];
      g.du[2*j+a]-=f*u[2*i+a];
    }
    for(let a=0;a<4;a++){
      g.dq[4*i+a]-=2*f*q[4*j+a];
      g.dq[4*j+a]-=2*f*q[4*i+a];
    }
  }
  const quartic=weight?chords(q,weight/4,g?.dq):0;
  return {bonds,quartic,total:bonds+quartic};
}

function turn(d,x,grad,dt,y){
  for(let i=0;i<x.length;i+=d){
    let normal=0,length=0;
    for(let j=i;j<i+d;j++)normal+=x[j]*grad[j];
    for(let j=i;j<i+d;j++){
      const z=x[j]-dt*(grad[j]-normal*x[j]);
      y[j]=z;length+=z*z;
    }
    const f=1/Math.sqrt(length);
    for(let j=i;j<i+d;j++)y[j]*=f;
  }
}

export function advance(s,p) {
  if(s.stalled)return;
  const old=energy(s,s,tmp);
  const ceiling=p.half?STEP/2:STEP;
  // The original hold starts its own solver with the initial step size.
  if(s.n===(p.half?2:1)*HOLD)s.dt=ceiling;
  for(let back=0;back<16;back++){
    const dt=s.dt;
    turn(2,s.u,tmp.du,dt,trial.u);
    turn(4,s.q,tmp.dq,dt,trial.q);
    if(p.frozen)trial.k.set(s.k);
    else for(let e=0;e<3*N;e++)trial.k[e]=stepLink(s.k[e],tmp.align[e],dt);
    const result=energy(trial,s);
    if(result.total<=old.total+1e-12*Math.max(1,Math.abs(old.total))){
      s.u.set(trial.u); s.q.set(trial.q); s.k.set(trial.k);
      s.energy=result;
      s.t+=dt;
      s.n++;
      s.dt=Math.min(ceiling,1.25*dt);
      return;
    }
    s.dt*=.5;
    s.cuts++;
  }
  s.stalled=true;
}

export function fresh(seed,K){
  const u=array(2*N),q=array(4*N),k=array(3*N).fill(K);
  const random=rnd(seed);
  for(let i=0;i<N;i++){
    const a=TAU*random(),b=TAU*random(),c=TAU*random();
    // Two circles with uniformly split squared radius give Haar on S³.
    const t=random(),r=Math.sqrt(t),v=Math.sqrt(1-t);
    u[2*i]=Math.cos(a);u[2*i+1]=Math.sin(a);
    q[4*i]=r*Math.cos(b);q[4*i+1]=r*Math.sin(b);
    q[4*i+2]=v*Math.cos(c);q[4*i+3]=v*Math.sin(c);
  }
  return {u,q,k};
}
