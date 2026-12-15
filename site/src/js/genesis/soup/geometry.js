import {L,N,point} from './lattice.js';
import {look,ropes} from './model.js';

const wrap=x=>x-L*Math.round(x/L),box=[L/2,L/2,L/2];
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const times=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const norm=v=>Math.hypot(...v);
const at=(p,o)=>minus(p,o).map(wrap);
const mix=(a,b,t)=>plus(times(a,1-t),times(b,t));
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const middle=(a,b)=>mix(a,b,.5);

// Render the paths of the measurements, never a hand-drawn approximation
// to an ideal link. Choose the periodic image by the segment midpoint. This
// leaves at most half a cell of overhang, with no fictitious chord at a seam.
function strands(s,p,a,view) {
  const result=[];
  let origin=box,tight=false;
  const lines=view==='threads';
  if(lines){
    const {loops,center}=ropes(s,p);
    if(center&&p.frame){
      origin=center;
      tight=true;
    }
    for(let j=0;j<2;j++)for(const path of loops[j]){
      let length=0;
      for(let i=1;i<path.length;i++)length+=norm(minus(path[i],path[i-1]));
      let u=0;
      for(let i=1;i<path.length;i++){
        const A=path[i-1],B=path[i];
        const half=times(minus(B,A),.5),next=u+2*norm(half)/length;
        const m=at(middle(A,B),origin);
        result.push([minus(m,half),plus(m,half),j,u,next]);
        u=next;
      }
    }
  }else{
    // A plaquette uses the dual edge through its centre. Pink denotes every
    // altered signed face, including sign changes, additions and removals.
    for(let e=0;e<3*N;e++){
      if(!a.edges[e]&&!a.foldEdges[e])continue;
      const pos=point(Math.floor(e/3));
      const a0=pos.map(v=>v+.5-8),b=[...a0];
      b[e%3]-=1;
      result.push([a0,b,a.edges[e]===a.foldEdges[e]?2:3,0,1]);
    }
  }
  const open=lines&&result.length<500;
  let radius=0;
  for(const [a,b] of result)radius=Math.max(radius,norm(a),norm(b));
  const lens=tight?Math.max(3.2,radius*1.15+.2):12.8;
  const thickness=lines?(.034+.019*open+.071*smooth((1000-result.length)/850)): .058;
  return {result,origin,lens,tight,thickness};
}

const stored=new WeakMap();
export function geometry(s,p,view){
  const a=look(s,p);
  const key=[view,p.longitude,p.latitude,p.frame,p.background].join('/');
  const hit=stored.get(a);
  if(hit?.key===key)return hit;
  const {result,origin,lens,tight,thickness}=strands(s,p,a,view);
  const detail=Math.min(1,2000/Math.max(1,result.length));
  const spark=[];
  if(p.background&&view==='threads'){
    // Absolute local signed volume modulates points on the original grid.
    // At very rough times this is cubature texture only, never a count.
    const scale=1/Math.max(.0001,Math.abs(a.charge[a.peak]));
    for(let i=0;i<N;i++){
      const site=at(point(i).map(x=>x+.5),origin);
      const f=Math.min(1,(Math.abs(a.charge[i])*scale)**.29);
      if(f>.028)spark.push([site,site,a.charge[i]<0?5:4,f,f]);
    }
  }
  const grid=[];
  if(!tight){
    for(let i=0;i<3;i++)for(const x of [-8,8])for(const y of [-8,8]){
      const corner=t=>i===0?[t,x,y]:i===1?[y,t,x]:[x,y,t];
      grid.push([corner(-8),corner(8),6,0,1]);
    }
  }
  const n=result.length;
  const rows=[...result,...grid,...spark];
  const data=new Float32Array(rows.length*9);
  for(let j=0;j<rows.length;j++){
    const [a,b,c,u,v]=rows[j],i=9*j;
    data.set(a,i);
    data.set(b,i+3);
    data[i+6]=c;data[i+7]=u;data[i+8]=v;
  }
  const frame={key,rows,n,data,lens,tight,thickness,detail};
  stored.set(a,frame);
  return frame;
}

export function camera(info,s,f) {
  const {width,height,zoom,yaw,pitch}=info;
  const size=.469*Math.min(width,height)/f.lens*zoom;
  const angle=yaw+.32+(info.reduce?0:.39*Math.min(1,s.t/8.7));
  const latitude=pitch+.18;
  const co=Math.cos(angle),si=Math.sin(angle);
  const c=Math.cos(latitude),d=Math.sin(latitude);
  return {size,axes:[[co,0,si],[d*si,c,-co*d],[-si*c,d,c*co]]};
}
