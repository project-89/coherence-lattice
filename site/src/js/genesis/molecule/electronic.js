import {edge,integrals} from './gaussian.js';
import {eigenSystem} from './eigen.js';

export const pairs=[[0,1],[0,2],[1,2]];
export function distances(q) {
  const d=[];
  for(let i=0;i<q.length;i+=2) for(let j=i+2;j<q.length;j+=2) {
    d.push((q[i]-q[j])**2+(q[i+1]-q[j+1])**2);
  }
  return d;
}

// First quantization in the non-orthogonal atomic basis. For H3 label the
// coordinates alpha, alpha, beta. Only the first two are antisymmetrized.
// For H2 the coordinates are alpha, beta, with four independent products.
// Each element of H has one h or one ERI, times spectator overlaps. G has
// only overlaps. Products are padded to three factors with slot 0 = 1.
function expand(n,{s,h,g}) {
  const basis=[];
  for(let i=0;i<n;i++) for(let k=0;k<n;k++) {
    if(n===2) basis.push([i,k]);
    else for(let j=i+1;j<n;j++) basis.push([i,j,k]);
  }
  const order=basis.length;
  const highSpin=basis.map(d=>{
    if(new Set(d).size<n) return 0;
    return n===2 ? d[0]===0?1:-1 : d[2]===1?-1:1;
  });
  const elements=[];
  for(const [u,a] of basis.entries()) for(const [v,b] of basis.entries()) {
    if(v>u) continue;
    const terms=[];
    function product(r,sign) {
      const overlaps=a.map((i,k)=>s(i,r[k]));
      if(n===2) overlaps.push(0);
      const add=(indices,metric=0)=>terms.push(...indices,sign,metric);
      add(overlaps,1);
      for(let k=0;k<n;k++) {
        const one=overlaps.slice();
        one[k]=h(a[k],r[k]);
        add(one);
        for(let l=0;l<k;l++) {
          const two=overlaps.slice();
          two[k]=g(a[k],r[k],a[l],r[l]);two[l]=0;
          add(two);
        }
      }
    }
    product(b,1);
    if(n===3) product([b[1],b[0],b[2]],-1);
    elements.push({u,v,terms:Int16Array.from(terms)});
  }
  return {order,elements,highSpin};
}

function form(u,M,v) {
  let sum=0;
  for(let i=0;i<u.length;i++) for(let j=0;j<v.length;j++) sum+=u[i]*M[i*u.length+j]*v[j];
  return sum;
}

// A projected even/odd occupation imbalance for the normalized pair. A third
// orbital is allowed to contribute to either projection. Different pairs'
// projections are not disjoint, so the c values are never added as charges.
function observe(S,P,n) {
  const D=new Float64Array(n*n);
  let count=0;
  for(let a=0;a<n;a++) for(let b=0;b<n;b++) {
    const p=P[a*n+b];
    count+=p*S[a*n+b];
    for(let i=0;i<n;i++) for(let j=0;j<n;j++)
      D[i*n+j]+=S[i*n+a]*p*S[b*n+j];
  }
  const alignment=[];
  for(let i=0;i<n;i++) for(let j=i+1;j<n;j++) {
    const s=S[i*n+j], trace=D[i*n+i]+D[j*n+j], cross=2*D[i*n+j];
    const plus=(trace+cross)/(2*(1+s)),minus=(trace-cross)/(2*(1-s));
    alignment.push(2*s/(1+s*s)*Math.max(0,(plus-minus)*.5));
  }
  return {count,alignment};
}

// Each factory owns its integral and matrix storage. Only the matrix API
// needs every Cartesian derivative. The exact solver asks for H and G alone.
function operators(terms,n) {
  const {slot,evaluate,values}=integrals(terms,n);
  const {order,elements,highSpin}=expand(n,slot);
  const H=new Float64Array(order*order), G=new Float64Array(order*order);
  const sensitivity=new Float64Array(values.length), x=new Float64Array(2*n);
  const bare={H,G,dH:null,dG:null,state};
  let full,q;
  function build(coords,derivatives=true) {
    q=distances(coords);
    if(q.some(d=>!(d>.04))) return null;
    x.set(coords);
    evaluate(q);
    for(const {u,v,terms:t} of elements) {
      let h=0,g=0;
      for(let l=0;l<t.length;l+=5) {
        const value=t[l+3]*values[t[l]]*values[t[l+1]]*values[t[l+2]];
        if(t[l+4]) g+=value;
        else h+=value;
      }
      H[u*order+v]=H[v*order+u]=h;
      G[u*order+v]=G[v*order+u]=g;
    }
    if(!derivatives) return bare;
    if(!full) {
      const blocks=()=>Array.from({length:2*n},()=>new Float64Array(order*order));
      full={H,G,dH:blocks(),dG:blocks(),state};
    }
    differentiate(full.dH,full.dG);
    return full;
  }

  // Each product has three factors, including any padded ones. First take
  // its derivatives in squared pair distances. The only distances depending
  // on R_i are q_ij, with gradient 2(R_i-R_j) at that centre.
  const dh=new Float64Array(3),dg=new Float64Array(3);
  function differentiate(dH,dG) {
    for(const {u,v,terms:t} of elements) {
      dh.fill(0);dg.fill(0);
      for(let l=0;l<t.length;l+=5) {
        const a=t[l],b=t[l+1],c=t[l+2],sign=t[l+3],d=t[l+4]?dg:dh;
        const A=sign*values[b]*values[c],B=sign*values[a]*values[c],C=sign*values[a]*values[b];
        for(let k=0;k<q.length;k++)
          d[k]+=A*values[a+1+k]+B*values[b+1+k]+C*values[c+1+k];
      }
      for(let i=0;i<n;i++) for(let axis=0;axis<2;axis++) {
        const p=2*i+axis;
        let h=0,g=0;
        for(let j=0;j<n;j++) if(i!==j) {
          const k=edge(i,j),scale=2*(x[p]-x[2*j+axis]);
          h+=scale*dh[k];g+=scale*dg[k];
        }
        dH[p][u*order+v]=dH[p][v*order+u]=h;
        dG[p][u*order+v]=dG[p][v*order+u]=g;
      }
    }
  }

  function state(c,energy) {
    const norm=form(highSpin,G,highSpin);
    const fraction=form(highSpin,G,c)**2/norm;
    const spin=n===3 ? .75+3*fraction : 2*fraction;
    let residual=0;
    for(let i=0;i<order;i++) {
      let f=0;
      for(let j=0;j<order;j++) f+=(H[i*order+j]-energy*G[i*order+j])*c[j];
      residual=Math.max(residual,Math.abs(f));
    }
    // At fixed coefficient direction with cᵀGc=1 the Rayleigh quotient
    // has derivative cᵀ (dH - E dG) c. Along a varying direction an extra
    // 2 dcᵀ(H-EG)c term is needed unless c is an eigenvector.
    // Reverse each short product to get the coefficient of every integral
    // change, including the response to the moving non-orthogonal basis.
    sensitivity.fill(0);
    for(const {u,v,terms:t} of elements) {
      const w=c[u]*c[v]*(u===v?1:2);
      for(let l=0;l<t.length;l+=5) {
        const a=t[l],b=t[l+1],d=t[l+2];
        const weight=w*t[l+3]*(t[l+4]?-energy:1);
        sensitivity[a]+=weight*values[b]*values[d];
        sensitivity[b]+=weight*values[a]*values[d];
        sensitivity[d]+=weight*values[a]*values[b];
      }
    }
    const P=[],S=[];
    for(let i=0;i<n;i++) for(let j=0;j<n;j++) {
      P.push(sensitivity[slot.h(i,j)]*(i===j?1:.5));
      S.push(values[slot.s(i,j)]);
    }
    const force=new Array(2*n).fill(0), r=q.map(Math.sqrt);
    let nuclear=0;
    for(let i=0;i<n;i++) for(let j=i+1;j<n;j++) {
      const k=edge(i,j);
      nuclear+=1/r[k];
      let derivative=-.5/(r[k]*q[k]);
      for(let a=4;a<values.length;a+=4) derivative+=sensitivity[a]*values[a+k+1];
      for(let u=0;u<2;u++) {
        const f=-2*derivative*(x[2*i+u]-x[2*j+u]);
        force[2*i+u]+=f;
        force[2*j+u]-=f;
      }
    }
    return {E:energy+nuclear,energy,nuclear,force,P,S,r,spin,residual,...observe(S,P,n)};
  }
  return {build,order,highSpin};
}

// build(x[, derivatives]) returns row-major electronic H,G and one matrix
// per planar coordinate Ax,Ay,Bx,By,... in dH,dG (null if disabled).
// Use the matrices and state(c, electronicRayleighEnergy) before the next
// build on this instance. Supply a G-normalized c. The returned state owns
// its arrays and includes nuclear repulsion in E and force. No eigensolve.
export function matrixBuilder(terms,n=3) {
  return operators(terms,n).build;
}

export function electronicSolver(terms,n=3) {
  const {build,order,highSpin}=operators(terms,n);
  const diagonalize=eigenSystem(order);
  return function solve(x,spinControl=false) {
    const matrices=build(x,false);
    if(!matrices) return null;
    const {H,G,state}=matrices;
    const eig=diagonalize(H,G);
    if(!eig) return null;
    const {levels,minPivot}=eig;
    let c=eig.c,energy=levels[0];
    if(spinControl) {
      const norm=form(highSpin,G,highSpin);
      c=highSpin.map(a=>a/Math.sqrt(norm));
      energy=form(c,H,c);
    }
    const {E,nuclear,force,P,S,r,spin,residual,count,alignment}=state(c,energy);
    return {E,energy,nuclear,levels,force,P,S,r,spin,residual,minPivot,gap:levels[1]-levels[0],count,alignment};
  };
}

export function densityAt(terms,x,P,a,b,z=0) {
  const n=x.length/2, chi=[];
  for(let i=0;i<n;i++) {
    const d=(x[2*i]-a)**2+(x[2*i+1]-b)**2+z*z;
    let value=0;
    for(const [alpha,c] of terms) value+=c*Math.exp(-alpha*d);
    chi.push(value);
  }
  return form(chi,P,chi);
}
