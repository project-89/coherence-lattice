// Contracted s Gaussian integrals and their exact first derivatives with
// respect to the three squared separations. A unit nucleus on each centre.
// Every integral occupies four neighbouring numbers [value, d01, d02, d12].
export const pair=(i,j)=>i<j ? j*(j+1)/2+i : i*(i+1)/2+j;
export const edge=(i,j)=>i+j-1; // for distinct indices 0,1,2 only

// F_n(x) = integral_0^1 t^(2n) exp(-x*t^2) dt. The local expansion at each
// half-integer follows by expanding exp((x0-x)*t^2). Evaluate its coefficients
// with a positive series for exp(x0*(1-t^2)), avoiding subtractive recurrence.
// F_1 = -F_0'. The half-step bound leaves |x0-x| <= 1/4 in the polynomial.
const order=13, high=38;
function coefficients() {
  const table=new Float64Array((2*high+1)*(order+1));
  for(let j=0;j<=2*high;j++) {
    const x=j/2;
    let factorial=1;
    for(let n=0;n<=order;n++) {
      if(n) factorial*=n;
      let term=Math.exp(-x)/((2*n+1)*factorial), sum=term;
      for(let k=1;k<=180 && term>sum*1e-17;k++) {
        term*=x/(n+k+.5);
        sum+=term;
      }
      table[j*(order+1)+n]=sum;
    }
  }
  return table;
}
let table;
export function boys(x,out) {
  if(x>=high) {
    out[0]=.5*Math.sqrt(Math.PI/x);
    out[1]=.5*out[0]/x;
    return;
  }
  table??=coefficients();
  const j=Math.round(2*x), h=j*.5-x, start=j*(order+1);
  let v=table[start+order],d=0;
  for(let k=start+order-1;k>=start;k--) {
    d=d*h+v;
    v=v*h+table[k];
  }
  out[0]=v;
  out[1]=d;
}

export function integrals(terms,n) {
  const m=n*(n+1)/2;
  const slot={
    s:(i,j)=>4*(1+pair(i,j)),
    h:(i,j)=>4*(1+m+pair(i,j)),
    g:(i,j,k,l)=>4*(1+2*m+pair(pair(i,j),pair(k,l))),
  };
  const values=new Float64Array(4*(1+2*m+m*(m+1)/2));
  const prim=[], coulomb=[];
  for(let i=0;i<n;i++) for(let j=0;j<=i;j++) {
    for(const [u,[a,c]] of terms.entries()) for(const [v,[b,d]] of terms.entries()) {
      if(i===j && v>u) continue;
      const p=a+b, mu=a*b/p, f=[0,0,0], decay=[0,0,0];
      f[i]+=a/p;f[j]+=b/p;
      if(i!==j) decay[edge(i,j)]=mu;
      const weight=(i===j && u!==v?2:1)*c*d*(Math.PI/p)**1.5;
      prim.push({i,j,p,mu,decay,f,weight,s:slot.s(i,j),h:slot.h(i,j)});
    }
  }
  // A product centre is barycentric. If its displacement from another has
  // coefficients u_i summing to zero, |sum u_i R_i|² = -sum_{i<j} u_i u_j R_ij².
  // Compile the geometric factors once. No molecular state is precomputed.
  function term(at,a,b,lambda,scale,nucleus=-1) {
    const A=prim[a], B=prim[b], q=B?B.f:[0,0,0];
    if(!B) q[nucleus]=1;
    const u=A.f[0]-q[0],v=A.f[1]-q[1],w=A.f[2]-q[2];
    const decay=A.decay.map((x,k)=>x+(B?B.decay[k]:0));
    coulomb.push(at,a,b,2*scale*Math.sqrt(lambda/Math.PI),
      -lambda*u*v,-lambda*u*w,-lambda*v*w,...decay);
  }
  for(const [a,A] of prim.entries()) {
    for(let k=0;k<n;k++) term(A.h,a,prim.length,A.p,-1,k);
    for(let b=0;b<=a;b++) {
      const B=prim[b], lambda=A.p*B.p/(A.p+B.p);
      // If two primitive products belong to the same contracted product,
      // both orders occur inside this one integral. Otherwise the triangular
      // storage already accounts for the interchange of electron labels.
      term(slot.g(A.i,A.j,B.i,B.j),a,b,lambda,A.s===B.s && a!==b?2:1);
    }
  }
  const ops=Float64Array.from(coulomb), S=new Float64Array(prim.length+1);
  S[prim.length]=1;
  const F=new Float64Array(2);
  function evaluate(q) {
    const x=q[0]??0, y=q[1]??0, z=q[2]??0;
    values.fill(0);
    values[0]=1;
    for(let a=0;a<prim.length;a++) {
      const {mu,decay,weight,s,h}=prim[a];
      const t=decay[0]*x+decay[1]*y+decay[2]*z;
      const u=S[a]=weight*Math.exp(-t);
      const T=mu*(3-2*t)*u;
      values[s]+=u;
      values[h]+=T;
      for(let k=0;k<3;k++) {
        values[s+k+1]-=decay[k]*u;
        values[h+k+1]-=decay[k]*(T+2*mu*u);
      }
    }
    for(let i=0;i<ops.length;i+=10) {
      const at=ops[i], k=ops[i+3]*S[ops[i+1]]*S[ops[i+2]];
      const a=ops[i+4], b=ops[i+5], c=ops[i+6];
      boys(Math.max(0,a*x+b*y+c*z),F);
      const v=k*F[0], d=k*F[1];
      values[at]+=v;
      values[at+1]-=ops[i+7]*v+a*d;
      values[at+2]-=ops[i+8]*v+b*d;
      values[at+3]-=ops[i+9]*v+c*d;
    }
    return values;
  }
  return {slot,evaluate,values};
}
