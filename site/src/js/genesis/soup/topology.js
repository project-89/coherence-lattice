// On a periodic cube, cut each cell into six oriented tetrahedra. There
// are three separate questions here. What does a density map suggest?
// How many preimages does a direction have? Can the fine and pooled
// fields be deformed continuously into one another on THIS mesh?
import {N,array,point,index,dot,neighbours} from './lattice.js';

const advance=(i,dir)=>neighbours[6*i+dir];
function simplices(reverse){
  const out=new Uint16Array(24*N);
  let n=0;
  const x=reverse?1:0,y=2,z=4;
  for(let i=0;i<N;i++){
    const base=reverse?advance(i,0):i;
    const tip=advance(advance(advance(base,x),y),z);
    for(const [a,b,sign] of [[x,y,1],[y,z,1],[z,x,1],[y,x,-1],[z,y,-1],[x,z,-1]]){
      const first=advance(base,a),second=advance(first,b);
      const swap=(sign<0)!==reverse;
      out[n++]=4*base;out[n++]=4*first;
      out[n++]=4*(swap?tip:second);out[n++]=4*(swap?second:tip);
    }
  }
  return out;
}
export const mesh=simplices(false), alternate=simplices(true);

export function det4(q,a,b,c,d) {
  const A=q[a],B=q[a+1],C=q[a+2],D=q[a+3];
  const E=q[b],F=q[b+1],G=q[b+2],H=q[b+3];
  const I=q[c],J=q[c+1],K=q[c+2],L=q[c+3];
  const M=q[d],P=q[d+1],Q=q[d+2],R=q[d+3];
  return (A*F-B*E)*(K*R-L*Q)-(A*G-C*E)*(J*R-L*P)
    +(A*H-D*E)*(J*Q-K*P)+(B*G-C*F)*(I*R-L*M)
    -(B*H-D*F)*(I*Q-K*M)+(C*H-D*G)*(I*P-J*M);
}

// Keast's degree-four rule. Compute polar radii from the Gram matrix, using
// unit vertices. Avoid rounding an unresolved map into an integer degree.
function invSquare(x){return 1/(x*x);}
const t=.1005964238332008,m=.3994035761667992-t;
function keast(q,a,b,c,d,D) {
  if(Math.abs(D)<1e-20)return 0;
  const ab=dot(q,a,b),ac=dot(q,a,c),ad=dot(q,a,d);
  const bc=dot(q,b,c),bd=dot(q,b,d),cd=dot(q,c,d);
  const A=1+ab+ac+ad,B=1+ab+bc+bd,C=1+ac+bc+cd,E=1+ad+bd+cd;
  const s=A+B+C+E;
  const one=(s+100)/196,at=20/196;
  const two=t*t*s+2*m*m,ct=2*t*m,dt=2*m*m;
  const center=-.07893333333333333*invSquare(s/16);
  const corners=.04573333333333333*(invSquare(one+at*A)+invSquare(one+at*B)
    +invSquare(one+at*C)+invSquare(one+at*E));
  const pairs=.14933333333333333*(invSquare(two+ct*(A+B)+dt*ab)+invSquare(two+ct*(A+C)+dt*ac)
    +invSquare(two+ct*(A+E)+dt*ad)+invSquare(two+ct*(B+C)+dt*bc)
    +invSquare(two+ct*(B+E)+dt*bd)+invSquare(two+ct*(C+E)+dt*cd));
  return D*(center+corners+pairs)/(12*Math.PI**2);
}

// The same three directions as the LP-093 readout. Test by Cramer's rule
// independently of the cubature. Each strictly positive cone gets its
// orientation sign. These are numerical diagnostics at generic targets.
const targets=[
  [-.8712341,.2913742,-.3128419,.2419283],
  [.1729384,-.7812349,.4129381,-.4351928],
  [-.3318274,-.2819283,-.8129384,.3861923]
].map(p=>p.map(x=>x/Math.hypot(...p)));
function inCone(q,a,b,c,d,p,D) {
  const x=det4(q,p,b,c,d);
  if(x*D<=0)return 0;
  const y=det4(q,a,p,c,d);
  if(y*D<=0)return 0;
  const z=det4(q,a,b,p,d);
  if(z*D<=0)return 0;
  const w=det4(q,a,b,c,p);
  if(w*D<=0||Math.max(Math.abs(x),Math.abs(y),Math.abs(z),Math.abs(w))>1e8*Math.abs(D))return 0;
  return Math.sign(D);
}
const buf=array(4*N+12);
targets.forEach((p,i)=>buf.set(p,4*N+4*i));
export function scan(spins,other=false) {
  const ids=other?alternate:mesh, q=buf;
  q.set(spins);
  let sum=0,mass=0,peak=0;
  const charge=other?null:array(N), counts=[0,0,0];
  for(let k=0;k<ids.length;k+=4){
    const a=ids[k],b=ids[k+1],c=ids[k+2],d=ids[k+3];
    const D=det4(q,a,b,c,d);
    if(Math.abs(D)<=1e-14)continue;
    for(let h=0;h<3;h++)counts[h]+=inCone(q,a,b,c,d,4*N+4*h,D);
    if(!other)charge[Math.floor(k/24)]+=keast(q,a,b,c,d,D);
  }
  if(!other)for(let i=0;i<N;i++){
    const v=charge[i];
    sum+=v;mass+=Math.abs(v);
    if(Math.abs(v)>Math.abs(charge[peak]))peak=i;
  }
  const degree=counts.every(x=>x===counts[0])?counts[0]:null;
  return {charge,counts,degree,sum,mass,peak};
}

export function phases(u) {
  const phase=array(3*N);
  for(let e=0;e<phase.length;e++){
    const a=2*Math.floor(e/3),b=2*neighbours[2*e];
    const c=u[a]*u[b]+u[a+1]*u[b+1],s=u[a]*u[b+1]-u[a+1]*u[b];
    phase[e]=a<b?Math.atan2(s,c):-Math.atan2(-s,c);
  }
  return phase;
}

export function vortices(u) {
  const phase=phases(u);
  let count=0;
  const winding=new Int8Array(3*N);
  for(let i=0;i<N;i++)for(let a=0;a<3;a++){
    const b=(a+1)%3;
    const j=advance(i,2*a),l=advance(i,2*b);
    const turn=phase[3*i+a]+phase[3*j+b]-phase[3*l+a]-phase[3*i+b];
    const n=Math.round(turn/(2*Math.PI));
    count+=Math.abs(n);
    winding[3*i+(a+2)%3]=n;
  }
  return {count,winding};
}

export function block(i){
  return ((i>>9)<<6)|(((i>>5)&7)<<3)|((i>>1)&7);
}
const count=N/8;
const blocks=Array.from({length:count},(_,i)=>{
  const x=2*(i>>6),y=2*((i>>3)&7),z=2*(i&7);
  return Array.from({length:8},(_,t)=>index(x+(t>>2),y+((t>>1)&1),z+(t&1)));
});

// LP-092 refinement criterion, for b=2. Each pair of parallel faces
// has opposite tilt relative to the bulk, so test one of the two.
function meanAndTilt(v,d,sites,pooled) {
  let length=0,a=0,b=0,c=0;
  for(let j=0;j<d;j++){
    let m=0,x=0,y=0,z=0;
    for(let t=0;t<8;t++){
      const h=v[d*sites[t]+j];
      m+=h;
      x+=t&4?h:-h;
      y+=t&2?h:-h;
      z+=t&1?h:-h;
    }
    pooled[d*sites[0]+j]=m;
    length+=m*m;a+=x*x;b+=y*y;c+=z*z;
  }
  length=Math.sqrt(length);
  if(!(length>1e-12))return Infinity;
  for(let j=0;j<d;j++){
    const x=pooled[d*sites[0]+j]/length;
    for(const i of sites)pooled[d*i+j]=x;
  }
  return Math.max(1-length/8,Math.sqrt(Math.max(a,b,c))/8);
}
function restore(u,q,sites,U,Q) {
  for(const i of sites){
    U[2*i]=u[2*i]; U[2*i+1]=u[2*i+1];
    for(let j=0;j<4;j++)Q[4*i+j]=q[4*i+j];
  }
}
function sides(id,signs) {
  const i=blocks[id][0],[x,y,z]=point(i);
  for(const d of [-2,2]){
    signs[block(index(x+d,y,z))]=1;
    signs[block(index(x,y+d,z))]=1;
    signs[block(index(x,y,z+d))]=1;
  }
}

// One common open hemisphere for the eight directions at each tetrahedron.
// Small/zero poles deliberately fail. δ is a numeric estimate of the
// clearance of the entire straight-line homotopy before normalization.
export function sharedMargin(a,b,i,j,k,l) {
  const A=a[i]+a[j]+a[k]+a[l]+b[i]+b[j]+b[k]+b[l];
  const B=a[i+1]+a[j+1]+a[k+1]+a[l+1]+b[i+1]+b[j+1]+b[k+1]+b[l+1];
  const C=a[i+2]+a[j+2]+a[k+2]+a[l+2]+b[i+2]+b[j+2]+b[k+2]+b[l+2];
  const D=a[i+3]+a[j+3]+a[k+3]+a[l+3]+b[i+3]+b[j+3]+b[k+3]+b[l+3];
  const norm=Math.sqrt(A*A+B*B+C*C+D*D);
  if(norm<1e-12)return -1;
  let least=norm;
  for(let h=0;h<4;h++){
    const t=h===0?i:h===1?j:h===2?k:l;
    least=Math.min(least,A*a[t]+B*a[t+1]+C*a[t+2]+D*a[t+3],
      A*b[t]+B*b[t+1]+C*b[t+2]+D*b[t+3]);
  }
  return least/norm;
}

export const EPS=1e-8;
// A shared S³ witness says nothing about the S¹ channel. If both endpoint
// phases turn by their short arcs, the unwrapped edge increment changes
// linearly from d_ij to d_ij + beta_j - beta_i. Check the branch cut at
// both ends. Then no 2π corrections survive in the plaquette sum.
export function branches(u,U,phase,marked) {
  const beta=array(N);
  for(let i=0;i<N;i++){
    const j=2*i;
    beta[i]=Math.atan2(u[j]*U[j+1]-u[j+1]*U[j],u[j]*U[j]+u[j+1]*U[j+1]);
  }
  let bad=0,margin=Math.PI;
  for(let e=0;e<3*N;e++){
    const i=Math.floor(e/3),j=neighbours[2*e];
    const d=phase[e],end=d+beta[j]-beta[i];
    const gap=Math.PI-Math.max(Math.abs(d),Math.abs(end));
    margin=Math.min(margin,gap);
    if(gap>EPS)continue;
    bad++;
    if(marked){marked[block(i)]=1;marked[block(j)]=1;}
  }
  return {bad,clearance:margin};
}

export function project(s,p) {
  const U=array(2*N),Q=array(4*N),fine=new Uint8Array(count);
  for(let id=0;id<count;id++){
    const sites=blocks[id];
    const a=meanAndTilt(s.u,2,sites,U),b=meanAndTilt(s.q,4,sites,Q);
    if(!Number.isFinite(a+b))fine[id]=1;
    if(p.mask==='face'&&Math.max(a,b)>p.threshold){fine[id]=1;sides(id,fine);}
  }
  let active=0;
  for(let h=0;h<count;h++)if(fine[h]){active++;restore(s.u,s.q,blocks[h],U,Q);}
  // Optionally begin from the most aggressive fold. If a tetrahedron lacks
  // a witness, restore ALL incident blocks together before the next pass.
  const marked=new Uint8Array(count);
  const phase=phases(s.u),guard=p.mask==='spin'||p.mask==='both';
  let margin=1,failed=0,rounds=0,reopened=0,circle;
  for(;;){
    margin=1; failed=0;
    marked.fill(0);
    for(let n=0;n<mesh.length;n+=4){
      const h=sharedMargin(s.q,Q,mesh[n],mesh[n+1],mesh[n+2],mesh[n+3]);
      margin=Math.min(margin,h);
      if(h>EPS)continue;
      failed++;
      if(guard)for(let l=n;l<n+4;l++)marked[block(mesh[l]/4)]=1;
    }
    circle=branches(s.u,U,phase,p.mask==='both'?marked:null);
    let added=0;
    if(guard)for(let i=0;i<count;i++)if(marked[i]&&!fine[i]){
      fine[i]=1;added++;
      restore(s.u,s.q,blocks[i],U,Q);
    }
    if(!added)break;
    reopened+=added;
    rounds++;
  }
  return {U,Q,fine,margin,failed,reopened,rounds,kept:active+reopened,...circle};
}

export function windingStudy(s,p) {
  const f=project(s,p),a=scan(s.q),b=f.kept===count?a:scan(f.Q);
  const va=vortices(s.u),vb=f.kept===count?va:vortices(f.U);
  let changes=0;
  for(let e=0;e<3*N;e++)if(va.winding[e]!==vb.winding[e])changes++;
  return {...f,charge:a.charge,peak:a.peak,foldCharge:b.charge,degree:a.degree,changes,
    foldDegree:b.degree,sum:a.sum,mass:a.mass,foldSum:b.sum,segments:va.count,
    foldSegments:vb.count,edges:va.winding,foldEdges:vb.winding};
}
