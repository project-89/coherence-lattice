import {radians, coords, rotor, sandwich, compose, basis} from './clifford-model.js';

const tau=2*Math.PI, ice='#91e9ec', gold='#ffdb9f', paper='#fff9ee', dim='#b4cddd', sky='#071523';
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const range=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function rng(n){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
function disk(c,x,y,r,colour,width=0) {
  c.beginPath();c.arc(x,y,r,0,tau);
  if(width>0){c.lineWidth=width;c.strokeStyle=colour;c.stroke();}
  else {c.fillStyle=colour;c.fill();}
}
function haze(c,x,y,r,ink,power=.18) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,ink);g.addColorStop(1,ink+'00');
  c.save();c.globalAlpha*=power;disk(c,x,y,r,g);c.restore();
}
function label(c,x,y,s,ink=dim,size=13,align='center',math=false){
  c.textBaseline='middle'; c.textAlign=align;
  c.font=(math?'italic ':'500 ')+size+'px '+(math?'Newsreader, Georgia, serif':'Inter, system-ui,sans-serif');
  c.lineWidth=3.1;c.strokeStyle=sky+'bb';c.strokeText(s,x,y);
  c.fillStyle=ink;c.fillText(s,x,y);
}
function stroke(c,points,ink,width=1,fill=false){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  if(fill){c.fillStyle=fill;c.closePath();c.fill();}
  if(ink){c.lineWidth=width;c.strokeStyle=ink;c.stroke();}
}
function luminous(c,points,ink,scale=1) {
  for(const [width,opacity] of [[19,'08'],[8,'14'],[4,'29'],[1.6,'fd']])stroke(c,points,ink+opacity,scale*width);
}
function point(c,x,y,r,ink){
  haze(c,x,y,r*5.5,ink,.42);
  disk(c,x,y,r,ink);disk(c,x,y,r*.44,paper);
}
function head(c,x,y,t,ink,r) {
  c.save();c.translate(x,y);c.rotate(t);
  stroke(c,[[0,0],[-r,-.43*r],[-.76*r,0],[-r,.43*r]],null,0,ink);c.restore();
}
function arrow(c,x,y,a,b,ink,r=12,thin=1){
  const dx=a-x,dy=b-y,n=Math.hypot(dx,dy);
  if(n<.01)return;
  const rr=Math.min(n*.53,r);
  luminous(c,[[x,y],[a-dx*rr*.75/n,b-dy*rr*.75/n]],ink,thin);
  head(c,a,b,Math.atan2(dy,dx),ink,rr);
}
export function resize(canvas) {
  const {width:w,height:h}=canvas.getBoundingClientRect();
  if(!w||!h)return null;
  const ratio=Math.min(2,devicePixelRatio||1), c=canvas.getContext('2d');
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  c.lineCap='round'; c.lineJoin='round';
  return {w,h,c};
}
export function chart(w,h){
  return {x:w*.365,y:h*.505,r:Math.min(w*.281,h*.394)};
}
function skyDots(c,w,h,n=250){
  const random=rng(23);
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){
    const x=random()*w,y=random()*h;
    const s=random()**4;
    disk(c,x,y,.35+.54*s,s>.5?ice+'79':paper+'32');
    if(s>.91)haze(c,x,y,6,ice,.2);
  }
  c.restore();
}

export function plane({w,h,c},degrees){
  const {x,y,r}=chart(w,h),a=radians(degrees);
  const dx=Math.cos(a)*r,dy=-Math.sin(a)*r;
  const tiny=w<420;
  c.clearRect(0,0,w,h);
  haze(c,x,y,r*1.56,'#1f6e8c',.31);
  skyDots(c,w,h);
  // A calibrated unit circle and a quarter-step grid in the same metric
  // as the parallelogram. One full turn is 360 degrees, no foreshortening.
  for(let i=-4;i<=7;i++){
    const t=x+i*r/4;
    stroke(c,[[t,y-r*1.08],[t,y+r*1.08]],i===0?'#a5ddfb35':'#a5ddfb11');
  }
  for(let i=-4;i<=4;i++){
    const t=y+i*r/4;
    stroke(c,[[x-r*1.09,t],[x+2.09*r,t]],i===0?'#a5ddfb65':'#a5ddfb11');
  }
  disk(c,x,y,r,ice+'61',1);
  for(let i=0;i<120;i++){
    const t=tau*i/120,tx=r*Math.cos(t),ty=r*Math.sin(t),end=i%10===0?1.065:1.028;
    stroke(c,[[x+tx*1.012,y+ty*1.012],[x+tx*end,y+ty*end]],i%10===0?ice+'a3':ice+'4f');
  }
  if(Math.abs(dy)>.01){
    const g=c.createLinearGradient(x,y,x+dx+r,y+dy);
    g.addColorStop(0,ice+'17');g.addColorStop(.56,degrees<0?'#4bc0fe5a':'#61e8cf55');g.addColorStop(1,gold+'3f');
    const corners=[[x,y],[x+r,y],[x+dx+r,y+dy],[x+dx,y+dy]];
    stroke(c,corners,gold+'9d',1,g);
    for(let i=1;i<12;++i){
      const f=i/12;
      stroke(c,[[x+dx*f,y+dy*f],[x+r+dx*f,y+dy*f]],ice+'33',.8);
      stroke(c,[[x+r*f,y],[x+r*f+dx,y+dy]],gold+'34',.8);
    }
    const seed=rng(795);
    for(let i=0;i<440*Math.abs(Math.sin(a));i++){
      const s=seed(),t=seed(),light=seed();
      disk(c,x+s*r+t*dx,y+t*dy,.3+.78*light,light>.5?ice+'98':gold+'a3');
    }
    const arc=range(100,t=>[x+.34*r*Math.cos(a*t),y-.34*r*Math.sin(a*t)]);
    stroke(c,arc,gold+'a9',1.4);
    if(Math.abs(a)>.3)head(c,...arc.at(-1),-a-Math.sign(a)*Math.PI/2,gold,6);
  }
  c.setLineDash([3,5]);
  stroke(c,[[x+dx,y+dy],[x+dx,y]],paper+'ae',1.25);
  c.setLineDash([]);
  // Highlight the projection separately from the fixed reference arrow.
  const offset=dy<=0?9:-9;
  luminous(c,[[x,y+offset],[x+dx,y+offset]],ice,1.7);
  disk(c,x+dx,y+offset,3,ice);
  arrow(c,x,y,x+r,y,ice,tiny?11:15,1.19);
  arrow(c,x,y,x+dx,y+dy,gold,tiny?11:16,1.33);
  point(c,x,y,tiny?3:4,paper);
  const bx=x+dx, by=y+dy;
  haze(c,bx,by,30,gold,.34);
  disk(c,bx,by,tiny?10:14,gold+'b7',1.4);
  disk(c,bx,by,tiny?14:20,gold+'35',1.2);
  label(c,x+r+13,y+(dy<=0?17:-18),'a',ice,tiny?18:25,'center',true);
  const px=clamp(x+dx*1.16,12,w-16);
  const py=clamp(y+dy*1.16+(Math.abs(dy)<r*.16?(dy<=0?-15:16):0),13,h-13);
  label(c,px,py,'b',gold,tiny?20:25,'center',true);
}
export function walks({w,h,c},degree,op){
  c.clearRect(0,0,w,h);
  const dx=Math.cos(radians(degree)),dy=-Math.sin(radians(degree));
  const r=Math.min(w*.211,h*.42);
  for(let i=0;i<2;i++){
    const ink=i?gold:ice,x=w*(i ? .755 : .245),y=h*.43;
    const ox=x-r*(1+dx)/2,oy=y-r*dy/2;
    const pts=[[ox,oy],[ox+r,oy],[ox+(1+dx)*r,oy+dy*r],[ox+dx*r,oy+dy*r],[ox,oy]];
    if(i)pts.reverse();
    const active=op!==(i?'ab':'ba');
    c.save();c.globalAlpha=active?1:.51;
    stroke(c,pts,ink,1.25,Math.abs(dy)>.005?ink+'1c':false);
    for(let j=0;j<4;j++){
      const [a,b]=pts[j], [u,v]=pts[j+1];
      head(c,(a+u)*.5,(b+v)*.5,Math.atan2(v-b,u-a),ink,8);
    }
    point(c,ox,oy,3,paper);
    label(c,x,h*.853,i?'ba':'ab',ink,23,'center',true);
    c.restore();
  }
  if(op==='symmetric'||op==='alternating')label(c,w/2,h*.85,op==='symmetric'?'+':'−',paper,22);
}
function camera(w,h,azimuth,withDial) {
  const a=radians(azimuth),p=radians(24),cx=w*(withDial ? .423 : .5),cy=h*.529;
  const radius=Math.min(h*.357,w*.321);
  const project=([x,y,z])=>{
    const dx=Math.cos(a)*x+Math.sin(a)*y,dy=Math.sin(a)*x-Math.cos(a)*y;
    const depth=Math.cos(p)*dy+Math.sin(p)*z;
    const size=radius/(1-depth/5);
    return [cx+size*dx,cy+size*(dy*Math.sin(p)-z*Math.cos(p)),depth];
  };
  return {project,cx,cy,radius};
}
// A perspective sphere with front/back meridian separation and material
// points. Positions come from the same 3D vectors as the numerical readout.
function globe({c,w,h},view,withDial) {
  c.clearRect(0,0,w,h);
  const cameraView=camera(w,h,view,withDial);
  const {cx,cy,radius:r,project}=cameraView;
  const limb=r/Math.sqrt(1-.04);
  haze(c,cx,cy,r*1.6,'#51bacf',.24);
  skyDots(c,w,h,155);
  const g=c.createRadialGradient(cx-.25*r,cy-.42*r,.05*r,cx,cy,limb);
  g.addColorStop(0,'#144a61');g.addColorStop(.52,'#0d2a40');g.addColorStop(.92,'#07172d');g.addColorStop(1,'#164357');
  disk(c,cx,cy,limb,g);
  disk(c,cx,cy,limb,ice+'9e',1.1);
  disk(c,cx,cy,limb*1.04,ice+'24',.8);
  const line3=fn=>{
    const points=range(84,t=>project(fn(t)));
    stroke(c,points,ice+'15',.72);
    let section=[];
    for (const point of points) {
      if(point[2]>.2)section.push(point);
      else if(section.length){stroke(c,section,ice+'36',.88);section=[];}
    }
    if(section.length)stroke(c,section,ice+'36',.88);
  };
  for(let i=0;i<12;i++){
    const angle=i*tau/24;
    line3(t=>[Math.cos(angle)*Math.cos(t*tau),Math.sin(angle)*Math.cos(t*tau),Math.sin(t*tau)]);
  }
  for(let i=-5;i<=5;i++){
    const z=Math.sin(i*tau/24),a=Math.sqrt(1-z*z);
    line3(t=>[a*Math.cos(t*tau),a*Math.sin(t*tau),z]);
  }
  // Equal area density in 3D via a Fibonacci lattice.
  for(let i=0;i<1050;i++){
    const z=(i+.5)/525-1,r0=Math.sqrt(1-z*z),t=i*2.399963;
    const [x,y,depth]=project([r0*Math.cos(t),r0*Math.sin(t),z]);
    if(depth<.18)continue;
    disk(c,x,y,1.04-depth*.45,depth<.45?ice+'a9':ice+'63');
  }
  [[1,0,0],[0,1,0],[0,0,1]].forEach((axis,i)=>{
    const xyz=project(axis.map(v=>1.2*v));
    stroke(c,[[cx,cy],xyz],dim+'72');
    label(c,xyz[0],xyz[1],'xyz'[i],paper,w<370?15:19,'center',true);
  });
  disk(c,cx,cy,3,paper);
  return cameraView;
}
export function globeSpin(surface,spin,angle,view,leftOnly){
  const {c,w,h}=surface;
  const {cx,cy,radius,project}=globe(surface,view,true);
  const initial=coords(spin.v), tip=coords(leftOnly?spin.left:spin.complete);
  if(!leftOnly){
    const around=t=>project([initial[0]*Math.cos(t),initial[0]*Math.sin(t),initial[2]]);
    stroke(c,range(150,t=>around(t*tau)),gold+'72',1.5);
    const arc=range(130,t=>around(radians(Math.min(360,angle)*t)));
    luminous(c,arc,gold,1.05);
    const arcLength=radians(Math.min(360,angle));
    if(arcLength>.2){
      const [x,y]=around(arcLength*.45),[xx,yy]=around(arcLength*.45+.035);
      head(c,x,y,Math.atan2(yy-y,xx-x),gold,9);
    }
  }
  const from=project(initial),to=project(tip);
  c.setLineDash([4,5]);stroke(c,[[cx,cy],from],paper,1.6);c.setLineDash([]);
  disk(c,from[0],from[1],5,paper,1.4);
  arrow(c,cx,cy,to[0],to[1],gold,13,1.5);
  point(c,to[0],to[1],5,gold);
  const r=Math.min(w*.103,h*.116);
  const x=w-r-6,y=r+15;
  disk(c,x,y,r,sky+'ee');disk(c,x,y,r,ice+'88',1.3);
  for(let i=0;i<20;i++){
    const t=tau*i/20,dx=Math.cos(t)*r,dy=Math.sin(t)*r;
    stroke(c,[[x+.89*dx,y+.89*dy],[x+dx,y+dy]],ice+'75');
  }
  const tx=x+spin.r[0]*r,ty=y-spin.r[3]*r;
  arrow(c,x,y,tx,ty,ice,10,1);
  point(c,tx,ty,3.6,ice);
  label(c,x,y+r+18,'Rotor',ice,w<370?12:14);
  if(leftOnly && Math.abs(spin.left[7])>1e-7)label(c,w/2,h-13,'Grade 3 is outside this drawing',gold,12);
}
export function routes(surface,angle,view){
  const {c,w}=surface;
  const {project,cx,cy}=globe(surface,view,false);
  const start=project([1,0,0]);
  point(c,start[0],start[1],4,paper);
  for(const opposite of [true,false]){
    const info=compose(angle,opposite);
    const first=opposite?6:3,second=opposite?3:6, ink=opposite?ice:gold;
    const arc=(plane,vector)=>range(90,t=>project(coords(sandwich(rotor(plane,t*angle),vector))));
    const a=arc(first,basis(1)),b=arc(second,info.middle);
    const last=b.at(-1);
    // yz first fixes x. Its second path is the gold path's first leg.
    // Offset only the stroke pattern, never the projected coordinates.
    if(!opposite)c.setLineDash([5,7]);
    stroke(c,a,ink,opposite?3:2.35);c.setLineDash([]);
    luminous(c,b,ink,1.1);
    c.setLineDash([5,6]);stroke(c,[[cx,cy],last],ink,1.4);c.setLineDash([]);
    const middle=a.at(-1);
    disk(c,middle[0],middle[1],opposite?9:7,ink,1.4);
    point(c,last[0],last[1],opposite?5:4,ink);
  }
  if(angle===180 || angle===0)label(c,w/2,14,'Same final direction',gold,13);
}
export function bondBars({c,w,h},comparison){
  c.clearRect(0,0,w,h);
  const pad=10,dx=(w-2*pad)/4, base=Math.max(42,h*.118);
  const cols=[0,3,5,6],rows=[comparison.local,comparison.adjusted,comparison.received];
  rows.forEach((row,i)=>{
    const y=base+i*(h-base-65)/2;
    const ink=i===2?gold:ice;
    const title=['Right state','Link','State after transport'][i];
    label(c,w/2,y-8,title,ink,w<400?13:16);
    for(let j=0;j<4;j++){
      const x=pad+dx*(j+.5),r=dx*.406,v=row[cols[j]],yy=y+Math.max(21,.069*h);
      const key=['1','xy','xz','yz'][j];
      const end=x+v*r;
      stroke(c,[[x-r,yy],[x+r,yy]],ice+'26',5);
      stroke(c,[[x,yy-8],[x,yy+8]],dim);
      if(Math.abs(v)>1e-7){luminous(c,[[x,yy],[end,yy]],ink,1.65);point(c,end,yy,3,ink);}
      label(c,x,yy+20,(Math.abs(v)<.0005?0:v).toFixed(2),paper,w<400?12:15);
      if(i===0)label(c,x,14,key,dim,16,'center',true);
    }
  });
}
