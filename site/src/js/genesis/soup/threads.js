// A direction on the Hopf sphere selects one complex line in C².
// Its inverse image in a tetrahedral field cuts straight segments on the
// original spatial mesh. Normalizing the interpolated four-vector cannot
// move a zero of a homogeneous linear equation.
import {N,L,point,array} from './lattice.js';
import {mesh} from './topology.js';

const wrap=d=>d-L*Math.round(d/L);
let incidence;
function triangulation() {
  const seen=new Map(),verts=[],cells=new Int32Array(mesh.length);
  for(let i=0;i<mesh.length;i+=4)for(let j=0;j<4;j++){
    // Choose boundary orientations. Neighbouring tetrahedra induce opposite
    // orientations on their common face, including across the periodic seam.
    const a=mesh[i+(j+1)%4]/4,b=mesh[i+(j+2)%4]/4,c=mesh[i+(j+3)%4]/4;
    const x=Math.min(a,b,c),z=Math.max(a,b,c),y=a+b+c-x-z;
    const key=(x*N+y)*N+z;
    let id=seen.get(key);
    if(!id){verts.push(x,y,z);id=verts.length/3;seen.set(key,id);}
    cells[i+j]=((a-b)*(b-c)*(c-a)>0?1:-1)*(j%2?-id:id);
  }
  return {faces:new Uint16Array(verts),cells};
}
const positions=Array.from({length:N},(_,i)=>point(i));
const real=array(N),imag=array(N);
function trace(q,theta,delta) {
  const {faces,cells}=incidence??=triangulation();
  const c=Math.cos(theta),s=Math.sin(theta),u=s*Math.cos(delta),v=s*Math.sin(delta);
  for(let i=0;i<N;i++){
    const k=4*i;
    real[i]=c*q[k]+u*q[k+2]-v*q[k+3];
    imag[i]=c*q[k+1]+v*q[k+2]+u*q[k+3];
  }
  const n=faces.length/3+1;
  const sign=new Int8Array(n),next=new Int32Array(n);
  const vertices=[];
  let singular=false;
  for(let i=1;i<n;i++){
    const a=faces[3*i-3],b=faces[3*i-2],d=faces[3*i-1];
    const r=real[b]*imag[d]-real[d]*imag[b];
    const t=real[d]*imag[a]-real[a]*imag[d];
    const h=real[a]*imag[b]-real[b]*imag[a];
    // Strict interior only. Report a degenerate contact instead of joining
    // unrelated endpoints by proximity. Generic target directions avoid it.
    if((r<0||t<0||h<0)&&(r>0||t>0||h>0))continue;
    if(Math.min(Math.abs(r),Math.abs(t),Math.abs(h))<=1e-13){
      // Repeated corners after a fold can give three zero minors on an
      // empty face. A common positive projection excludes a zero safely.
      const x=real[a]+real[b]+real[d],y=imag[a]+imag[b]+imag[d];
      const least=Math.min(x*real[a]+y*imag[a],x*real[b]+y*imag[b],x*real[d]+y*imag[d]);
      if(least<=1e-12*Math.hypot(x,y))singular=true;
      continue;
    }
    const total=r+t+h;
    const A=positions[a],B=positions[b],C=positions[d];
    const x=[];
    for(let j=0;j<3;j++)x.push(A[j]+(t*wrap(B[j]-A[j])+h*wrap(C[j]-A[j]))/total);
    vertices[i]=x;
    sign[i]=Math.sign(total);
  }
  for(let i=0;i<cells.length;i+=4){
    let start=0,end=0;
    for(let j=i;j<i+4;j++){
      const k=cells[j],id=Math.abs(k),side=sign[id]*k;
      if(side<0){if(start)singular=true;start=id;}
      if(side>0){if(end)singular=true;end=id;}
    }
    if(start&&end)next[start]=end;
    else if(start||end)singular=true;
  }
  const loops=[];
  for(let i=1;i<n;i++){
    if(!next[i])continue;
    const path=[vertices[i]];
    let at=i;
    do{
      const b=next[at];
      next[at]=0;
      if(!b){singular=true;break;}
      const x=path.at(-1),y=vertices[b];
      path.push([x[0]+wrap(y[0]-x[0]),x[1]+wrap(y[1]-x[1]),x[2]+wrap(y[2]-x[2])]);
      at=b;
    }while(at!==i);
    if(at===i)loops.push(path);
  }
  return {loops,singular};
}

const center=(path,d)=>{
  let lo=Infinity,hi=-Infinity;
  for(const p of path){lo=Math.min(lo,p[d]);hi=Math.max(hi,p[d]);}
  return (lo+hi)/2;
};
const span=path=>[0,1,2].map(d=>center(path,d));
const closed=path=>path[0].every((v,d)=>Math.abs(v-path.at(-1)[d])<1e-7);
function near(path,origin){
  const offset=span(path).map((x,d)=>L*Math.round((origin[d]-x)/L));
  return path.map(p=>[p[0]+offset[0],p[1]+offset[1],p[2]+offset[2]]);
}

// Count mixed crossings with depth in an oblique projection onto z=0.
// A crossing exactly on a knot or on the other curve is inconclusive.
export function crossingNumber(a,b,u,v) {
  const flatten=p=>[p[0]-u*p[2],p[1]-v*p[2],p[2]];
  const x=a.map(flatten),y=b.map(flatten);
  let score=0;
  for(let i=1;i<x.length;i++){
    const A=x[i-1],dx=x[i][0]-A[0],dy=x[i][1]-A[1];
    for(let j=1;j<y.length;j++){
      const B=y[j-1],ex=y[j][0]-B[0],ey=y[j][1]-B[1];
      const D=dx*ey-dy*ex;
      const rx=B[0]-A[0],ry=B[1]-A[1];
      if(Math.abs(D)<1e-14){
        if(Math.abs(dx*ry-dy*rx)<1e-12)return null;
        continue;
      }
      const t=(rx*ey-ry*ex)/D,s=(rx*dy-ry*dx)/D;
      const margin=Math.min(t,s,1-t,1-s);
      if(margin < -1e-9)continue;
      const diff=A[2]+t*(x[i][2]-A[2])-B[2]-s*(y[j][2]-B[2]);
      if(margin<=1e-9||Math.abs(diff)<1e-8)return null;
      score+=Math.sign(D)*Math.sign(diff);
    }
  }
  return score%2?null:score/2;
}

// Only assign an ordinary linking number to one compact disjoint pair in
// one common open periodic box. Three independent viewing directions must
// agree. The more general torus link problem is deliberately left open.
export function linking(a,b){
  if(!closed(a)||!closed(b)||a.length*b.length>1e6)return null;
  const o=span(a),lift=near(b,o);
  const middle=span(a.concat(lift));
  for(const path of [a,lift])for(const p of path)for(let d=0;d<3;d++)
    if(Math.abs(p[d]-middle[d])>=L/2-1e-7)return null;
  const answers=[[.2183,.3758],[-.5721,.2495],[.4726,-1.1372]].map(
    ([u,v])=>crossingNumber(a,lift,u,v));
  return answers.every(x=>x===answers[0])?answers[0]:null;
}
export function threads(q,longitude=0,latitude=0) {
  const a=(latitude+90)*Math.PI/360,d=longitude*Math.PI/180;
  const x=trace(q,a,d),y=trace(q,a+Math.PI/2,d);
  const singular=x.singular||y.singular;
  const loops=[x.loops,y.loops];
  const compact=!singular&&x.loops.length===1&&y.loops.length===1;
  let center=null,link=null;
  if(compact){
    const r=x.loops[0],s=y.loops[0];
    link=linking(r,s);
    if(link!==null)center=span(r.concat(near(s,span(r))));
  }
  return {loops,singular,link,center};
}
