// Find the bottom ray with a succession of two-dimensional turns. No
// reference eigenvectors or eigenvalues enter the steps or the release test.
// Matrices are real and row-major. The caller owns the generalized basis.
import {relax} from '../matter/physics.js';

export const DELTA=.01;                  // Hartree above the Rayleigh quotient
export const tolerance={study:1e-3,careful:1e-5,strict:1e-7};
const INNER=1.25;                        // dimensionless settling time

function dot(a,b){
  let sum=0;
  for(let k=0;k<a.length;k++)sum+=a[k]*b[k];
  return sum;
}
function normalize(v){
  const h=Math.sqrt(dot(v,v));
  if(!(h>0))throw Error('The electronic seed needs a nonzero direction.');
  for(let i=0;i<v.length;i++)v[i]/=h;
}
function apply(A,x,out,transpose=false){
  const n=x.length;
  for(let i=0;i<n;i++){
    let s=0;
    for(let j=0;j<n;j++)s+=(transpose?A[j*n+i]:A[i*n+j])*x[j];
    out[i]=s;
  }
}

// Also used to test the shifted complement. A small positive pivot can
// be inconclusive in Float64. Treat it as a refusal.
function cholesky(A,n,L){
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
    let v=A[i*n+j];
    for(let k=0;k<j;k++)v-=L[i*n+k]*L[j*n+k];
    if(i===j){
      if(!(v>1e-10))return false;
      L[i*n+i]=Math.sqrt(v);
    }else L[i*n+j]=v/L[j*n+j];
  }
  return true;
}
function inverse(L,n,B){
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
    let v=Number(i===j);
    for(let k=j;k<i;k++)v-=L[i*n+k]*B[k*n+j];
    B[i*n+j]=v/L[i*n+i];
  }
}
function whiten(B,H,n,tmp,out){
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    let v=0;
    for(let k=0;k<=i;k++)v+=B[i*n+k]*H[k*n+j];
    tmp[i*n+j]=v;
  }
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
    let v=0;
    for(let k=0;k<=j;k++)v+=tmp[i*n+k]*B[j*n+k];
    out[i*n+j]=out[j*n+i]=v;
  }
}

// Check P (A − shift I) P + y yᵀ on the WHOLE space. P = I − y yᵀ.
// Restricting this to the current plane would miss lower competing states.
function isolated(A,y,Ay,mu,work,factor){
  const n=y.length,shift=mu+DELTA;
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++)
    work[i*n+j]=A[i*n+j]-(i===j?shift:0)-Ay[i]*y[j]-y[i]*Ay[j]+
      (mu+shift+1)*y[i]*y[j];
  return cholesky(work,n,factor);
}

// Set up the force envelope once per geometry. Each partial derivative of
// the moving metric enters both the approximate force and its error budget.
function envelope(H,G,n,B,tmp,D,M){
  const slopes=[];
  for(let k=0;k<H.length;k++){
    whiten(B,G[k],n,tmp,D);
    whiten(B,H[k],n,tmp,M);
    slopes.push([Math.sqrt(dot(M,M)),Math.sqrt(dot(D,D))]);
  }
  return function bound(mu,defect){
    let peak=0;
    for(const [h,g] of slopes){
      // Triangle inequality avoids subtracting nearly equal norm squares.
      const d=h+Math.abs(mu)*g;
      peak=Math.max(peak,(2*Math.SQRT2*d+defect*g)*defect/DELTA);
    }
    return peak;
  };
}

export function planeSolver(n){
  const matrix=()=>new Float64Array(n*n), vec=()=>new Float64Array(n);
  const L=matrix(),B=matrix(),A=matrix(),tmp=matrix(),D=matrix(),M=matrix();
  const Ay=vec(),d=vec(),Ad=vec();

  // No hidden persistent state. Only the seed and gain can carry information
  // across geometries. This keeps two interleaved trials independent.
  return function settle({H,G,dH,dG},seed,gain,{grade,rule,budget,frozen}){
    if(!cholesky(G,n,L))return null;
    inverse(L,n,B);
    whiten(B,H,n,tmp,A);
    const guard=envelope(dH,dG,n,B,tmp,D,M);
    const y=vec();
    apply(L,seed,y,true);
    normalize(y);
    const limit=tolerance[grade];
    let k=gain,previous=0,turn=0,alignment=1;
    for(let steps=0;;steps++){
      apply(A,y,Ay);
      const mu=dot(y,Ay);
      // Tangent towards lower energy. Remove round-off along the ray
      // before normalizing, especially at a nearly stationary point.
      for(let i=0;i<n;i++)d[i]=mu*y[i]-Ay[i];
      const defect=Math.sqrt(dot(d,d)),energy=defect*defect/DELTA;
      const bound=guard(mu,defect);
      const ready=energy<=limit&&(rule==='energy'||bound<=limit);
      if(ready||steps===budget||defect<5e-15){
        const gap=isolated(A,y,Ay,mu,tmp,M);
        const c=vec();
        apply(B,y,c,true);
        const reason=!ready?'budget':!gap?'gap':null;
        return {c,y,k,mu,steps,defect,bound,energy,turn,alignment,reason,gap,previous};
      }
      const parallel=dot(d,y);
      for(let i=0;i<n;i++)d[i]-=parallel*y[i];
      normalize(d);
      apply(A,d,Ad);
      const nu=dot(d,Ad),off=dot(d,Ay);
      // On span(y,d), E = m + a cos(2β) + b sin(2β). Move the
      // double-angle hand by the exact scalar flow at held positive K.
      const goal=Math.atan2(-2*off,nu-mu);
      const remaining=2*Math.atan(Math.tan(goal/2)*Math.exp(-k*INNER));
      turn=.5*(goal-remaining);
      const u=Math.cos(turn),v=Math.sin(turn);
      for(let i=0;i<n;i++)y[i]=u*y[i]+v*d[i];
      normalize(y);
      alignment=Math.cos(.5*remaining)**2;
      if(!frozen)k=relax(alignment,k,INNER,4);
      previous=mu;
    }
  };
}
