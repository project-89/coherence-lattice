// Dimensionless, spatially flat FLRW distance integrals over the DESI
// low-redshift range only. H0 and the drag-epoch sound horizon enter as
// a single scale. Radiation is omitted in this late-time exercise.
export const speed=299792.458;
export function inverseHubble(z,p){
  const a=1+z;
  const de=a**(3*(1+p.w+p.wa))*Math.exp(-3*p.wa*z/a);
  return 1/Math.sqrt(p.matter*a**3+(1-p.matter)*de);
}
export function shape(z,p,n=64){
  const step=z/n;
  const DH=inverseHubble(z,p);
  let sum=1+DH,time=1+DH/(1+z);
  for(let i=1;i<n;i++){
    const v=i*step,d=(i%2?4:2)*inverseHubble(v,p);
    sum+=d;time+=d/(1+v);
  }
  const DM=sum*step/3;
  return {DM,DH,DV:Math.cbrt(z*DM*DM*DH),lookback:time*step/3};
}

// Cholesky whitening. The published covariance is supplied in native row
// order, including the reversed final pair. Never re-sort before whitening.
export function cholesky(covariance){
  const L=covariance.map(row=>row.map(()=>0));
  for(let i=0;i<L.length;i++)for(let j=0;j<=i;j++){
    let a=covariance[i][j];
    for(let k=0;k<j;k++)a-=L[i][k]*L[j][k];
    L[i][j]=i===j?Math.sqrt(a):a/L[j][j];
  }
  return L;
}
export function whiten(L,x){
  const result=x.slice();
  for(let i=0;i<x.length;i++){
    let t=x[i];
    for(let j=0;j<i;j++)t-=L[i][j]*result[j];
    result[i]=t/L[i][i];
  }
  return result;
}
const inner=(x,y)=>x.reduce((a,v,i)=>a+v*y[i],0);
export function evaluate(data,p) {
  const {rows,covariance}=data;
  const L=cholesky(covariance);
  const z=[...new Set(rows.map(r=>r[0]))];
  const shapes=z.map(a=>shape(a,p));
  const model=rows.map(([a,kind])=>shapes[z.indexOf(a)][kind]);
  const y=whiten(L,rows.map(r=>r[2])),m=whiten(L,model);
  const optimal=inner(y,m)/inner(m,m);
  const error=s=>m.reduce((a,v,i)=>a+(s*v-y[i])**2,0);
  const input=speed/(p.hubble*p.ruler);
  const scale=p.profile?optimal:input;
  const samples=rows.map(([a,kind,value],i)=>{
    const predicted=scale*model[i],sigma=Math.sqrt(covariance[i][i]);
    return {z:a,kind,value,sigma,predicted,pull:(value-predicted)/sigma,ratio:predicted/value};
  });
  const bins=z.map(a=>{
    const points=samples.filter(s=>s.z===a);
    const cross=points.find(s=>s.kind==='DM')??points[0];
    const along=points.find(s=>s.kind==='DH')??points[0];
    return {z:a,isotropic:points.length===1,cross:cross.ratio,along:along.ratio,
      mismatch:Math.max(...points.map(q=>Math.abs(q.pull)))};
  });
  return {chi:error(scale),inputChi:error(input),best:error(optimal),scale,optimal,samples,bins};
}
