// Symmetric generalized eigensystem H c = E G c. Scratch arrays belong
// to one solver only. No electronic vector is continued between geometries.
export function eigenSystem(n) {
  const array=()=>new Float64Array(n*n);
  const L=array(), B=array(), A=array(), V=array(), T=array();
  return (H,G)=>{
    // Lower Cholesky factor L of the determinant metric. B = inverse(L).
    let minPivot=Infinity;
    for(let i=0;i<n;i++) {
      const row=i*n;
      for(let j=0;j<=i;j++) {
        const col=j*n;
        let value=G[row+j];
        for(let k=0;k<j;k++) value-=L[row+k]*L[col+k];
        if(i===j) {
          if(!(value>1e-9)) return null;
          minPivot=Math.min(minPivot,value);
          L[row+i]=Math.sqrt(value);
        } else L[row+j]=value/L[col+j];
      }
      for(let j=0;j<=i;j++) {
        let value=i===j?1:0;
        for(let k=j;k<i;k++) value-=L[row+k]*B[k*n+j];
        B[row+j]=value/L[row+i];
      }
    }
    for(let i=0;i<n;i++) for(let j=0;j<n;j++) {
      let t=0;
      for(let k=0;k<=i;k++) t+=B[i*n+k]*H[k*n+j];
      T[i*n+j]=t;
    }
    for(let i=0;i<n;i++) for(let j=0;j<=i;j++) {
      let t=0;
      for(let k=0;k<=j;k++) t+=T[i*n+k]*B[j*n+k];
      A[i*n+j]=A[j*n+i]=t;
    }
    // Cyclic Jacobi rotations on B H Bᵀ. Resolve all roots in the M_s block
    // to measure the actual gap to the next state, including exact ties.
    V.fill(0);
    for(let i=0;i<n;i++) V[i*n+i]=1;
    for(let sweep=0;sweep<24;sweep++) {
      let done=true;
      for(let p=0;p<n;p++) for(let q=p+1;q<n;q++) {
        const a=p*n,b=q*n, off=A[a+q];
        if(Math.abs(off)<3e-15) continue;
        done=false;
        const t=(A[b+q]-A[a+p])/(2*off);
        const u=(t<0?-1:1)/(Math.abs(t)+Math.sqrt(1+t*t));
        const c=1/Math.sqrt(1+u*u),s=u*c;
        A[a+p]-=off*u;
        A[b+q]+=off*u;
        A[a+q]=A[b+p]=0;
        for(let i=0;i<n;i++) {
          const j=n*i;
          if(i!==p && i!==q) {
            const x=A[j+p],y=A[j+q];
            A[j+p]=A[a+i]=c*x-s*y;
            A[j+q]=A[b+i]=s*x+c*y;
          }
          const x=V[j+p],y=V[j+q];
          V[j+p]=c*x-s*y;
          V[j+q]=s*x+c*y;
        }
      }
      if(done) break;
      if(sweep===23) return null;
    }
    const order=Array.from({length:n},(_,i)=>i).sort((i,j)=>A[i*n+i]-A[j*n+j]);
    const levels=order.map(i=>A[i*n+i]);
    const c=new Float64Array(n);
    for(let i=0;i<n;i++) for(let k=i;k<n;k++) c[i]+=B[k*n+i]*V[k*n+order[0]];
    return {c,levels,minPivot};
  };
}
