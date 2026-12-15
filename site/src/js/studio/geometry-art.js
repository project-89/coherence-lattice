// Pure redraws of a single trial. The studio owns time, input and the canvas.
import {ice,gold,blue,chalk,grid} from '../physics/observatory.js';
import geometry from './geometry.js';
const {PI,sin,cos,min,max,sqrt,abs}=Math,d=PI/180,tau=2*PI;
const dim='#91adbe',navy='#081d2c',rose='#ffaf93',faint='#29495e';
const number=(v,n=2)=>Number(v.toFixed(n)).toString().replace('-','−');
const point=(a,b,r,t)=>[a+r*cos(t),b-r*sin(t)];
const degrees=x=>number(x,1)+'°';
const items={};
function scene(id,i,description,draw) {
  (items[id]??={})[i]={description,draw};
}
export function caption(id,i) {return items[id]?.[i]?.description||'';}
export function illustrate(v,id,i,x,y) {
  const scene=items[id]?.[i];
  if (!scene || v.w<1 || v.h<1) return;
  const {w,h,ctx}=v;
  // Keep labels outside the variable geometry, including at the slider ends.
  const wide=w>=475, width=wide?w*.61:w, height=wide?h:h-34;
  const a=width/2,b=height/2,r=min(width*.35,height*.395);
  function read(label,value,col=gold) {
    if(wide) {
      v.line(width,b-35,width,b+35,faint);
      v.text(label,(w+width)/2,b-18,dim,12);
      v.text(value,(w+width)/2,b+12,col,21);
    } else {
      v.text(label+'   ·   '+value,a,h-17,col,13);
    }
  }
  const p=(t,length=1)=>point(a,b,r*length,t);
  function arc(t0,t1,rad,col,weight=2.5) {
    v.path(t=>p(t0+(t1-t0)*t,rad),col,weight);
  }
  function axes() {
    v.line(a-r*1.2,b,a+r*1.2,b,grid);v.line(a,b-r*1.14,a,b+r*1.14,grid);
  }
  function dial(){
    v.glow(a,b,r*1.25,'#216981',.27);
    v.dial(a,b,r);axes();
  }
  function polygon(points,fill,stroke=grid) {
    ctx.beginPath();for(const [X,Y] of points) ctx.lineTo(X,Y);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();
  }
  function dashed(start,end,col=grid) {
    ctx.setLineDash([3,4]);v.line(...start,...end,col,1.3);ctx.setLineDash([]);
  }
  function dotAngle(theta) {
    const tip=p(theta,.88),base=[tip[0],b];
    dashed(tip,base,dim);v.hand(a,b,r*.88,theta,ice);
    v.line(a,b,...base,gold,3);v.star(...base,3.7,gold);
  }
  ctx.save();
  try {scene.draw({v,w:width,h:height,a,b,r,p,read,arc,axes,dial,polygon,dashed,dotAngle},x,y);}
  finally {ctx.restore();}
}

// Manifolds
scene('manifolds',0,'The gold segment measures the gap between the tangent sheet and a unit sphere.',({v,a,h,read},x,y)=>{
  const r=min(a*.79,h*.755),top=(h-r)/2,c=top+r,X=a+x*r,Y=top+y*r;
  const g=v.ctx.createLinearGradient(0,top,0,c);g.addColorStop(0,'#21566b');g.addColorStop(1,'#081e30');
  v.ctx.beginPath();v.ctx.arc(a,c,r,PI,2*PI);v.ctx.closePath();v.ctx.fillStyle=g;v.ctx.fill();
  for(let m=-1;m<=1.001;m+=.2) v.path(t=>[a+r*m*sin(t*PI/2),c-r*cos(t*PI/2)],'#4a8697',.85);
  for(let j=1;j<=9;j++) {
    const theta=j*PI/18,rad=r*sin(theta),H=c-r*cos(theta);
    v.line(a-rad,H,a+rad,H,'#407488',.85);
  }
  v.path(t=>[a-r*cos(PI*t),c-r*sin(PI*t)],ice,1.8);
  v.line(a-r*1.17,top,a+r*1.17,top,'#c2e7f3',1.5);
  v.line(a,top,X,top,ice,2.1);
  v.line(a,c,X,Y,'#9ee7ea',1.5);
  v.line(X,top,X,Y,gold,3.5);v.star(a,top,3,ice);v.star(X,Y,4,ice);v.star(X,top,4,gold);
  v.circle(a,c,3,chalk,true);
  read('Gap below glass',number(y,3));
});
scene('manifolds',1,'One pin casts a gold projection on the diagonal axis of a second map.',({v,a,b,r,axes,dashed,read},x,y)=>{
  axes();
  for(const m of [-1,1]) v.line(a-r,b+m*r,a+r,b-m*r,m===1?gold:blue,1.4);
  const P=[a+.4*r,b-.2*r*x],D=[a+y*r/(5*sqrt(2)),b-y*r/(5*sqrt(2))];
  dashed([P[0],b],P,dim);dashed(P,D,chalk);
  v.arrow(a,b,...P,ice);v.star(...D,4,gold);v.star(...P,3.2,ice);
  read('Diagonal coordinate',number(y));
});
scene('manifolds',2,'The gold velocity lies on the tangent line after removing the radial part of the blue push.',({v,a,b,r,p,dashed,read},x,y)=>{
  const t=x*d,P=p(t,.46),end=(l)=>[P[0]-l*sin(t)*r,P[1]-l*cos(t)*r];
  const V=[P[0]+.36*r,P[1]-.48*r],T=end(.12*y);
  v.circle(a,b,r*.46,grid);v.line(a,b,...P,dim,2);v.line(...end(-.8),...end(.8),grid);
  dashed(V,T,dim);v.arrow(...P,...V,blue);v.arrow(...P,...T,gold,2.6);
  v.star(...P,3,ice);v.star(...T,3,gold);
  read('Tangent speed',number(y));
});
scene('manifolds',3,'Viewed from the pole, the same angular span cuts a shorter arc on a smaller latitude circle.',({v,a,b,r,p,arc,read},x,y)=>{
  const f=cos(x*d);
  for(let i=0;i<=6;i++) v.circle(a,b,r*cos(i*PI/14),faint);
  for(const t of [PI/2-1,PI/2+1])v.line(a,b,...p(t),dim);
  v.circle(a,b,r*f,grid);arc(PI/2-1,PI/2+1,1,ice);arc(PI/2-1,PI/2+1,f,gold,3.5);
  v.star(...p(PI/2+1,f),3,gold);v.star(a,b,2.5,ice);
  read('Arc length',number(y));
});
scene('manifolds',4,'The cyan walking arrow stays fixed while its gold component turns with the second axis.',({v,a,b,r,p,dial,dashed,read},x,y)=>{
  dial();const t=x*d+PI/2,P=p(PI/6,.85),D=p(t,.85*y);
  v.arrow(a,b,...p(t-PI/2),blue);v.arrow(a,b,...p(t),dim);
  dashed(P,D);v.arrow(a,b,...P,ice,2.6);v.arrow(a,b,...D,gold,3);v.star(...D,3,gold);
  read('Second component',number(y));
});
scene('manifolds',5,'Cyan traces the walk along the equator and gold traces the shortest available arc.',({v,a,b,r,p,arc,read},x,y)=>{
  v.circle(a,b,r,grid);v.circle(a,b,r*.79,grid);
  const t=x*d;arc(0,t,1,ice,3);arc(0,t>PI?t-tau:t,.79,gold,3);
  v.line(a,b,...p(0),grid);v.line(a,b,...p(t),dim);
  v.star(...p(0),3,chalk);v.star(...p(t),4,ice);v.star(...p(t,.79),3,gold);
  read('Excess length',number(y,3));
});
scene('manifolds',6,'In a view from above the pole, the two meridians enclose the coloured sector of the northern hemisphere.',({v,a,b,r,p,arc,polygon,read},x,y)=>{
  v.circle(a,b,r,grid);for(let j=1;j<=5;j++)v.circle(a,b,r*cos(PI*j/12),faint);
  polygon([[a,b],...Array.from({length:65},(_,i)=>p(y*i/64))],y<0?'#7ed9f328':'#f7bf732e');
  arc(0,y,1,ice);v.arrow(...p(y),a,b,ice);v.arrow(a,b,...p(0),ice);
  v.star(a,b,3,gold);read('Carried turn',number(y,3)+' rad');
});

// Lie groups and rotors
scene('lie',0,'The needle starts 60 degrees above east and its gold shadow follows the two turns combined.',({v,a,b,p,arc,dial,dotAngle,read},x,y)=>{
  dial();const start=PI/3,end=start+x*d;
  v.line(a,b,...p(start,.88),blue,2);v.circle(...p(start,.88),3,blue);
  arc(0,start,.35,blue,2);arc(start,end,.67,'#a8e3f092',1.6);
  dotAngle(end);read('Eastward shadow',number(y));
});
scene('lie',1,'Cyan marks the nose after the left turn comes first and gold marks it after the roll comes first.',({v,a,b,r,read,dashed},x,y)=>{
  const project=(u,z)=>[a-.66*r*u,b+.38*r*u-.86*r*z];
  v.path(t=>project(cos(t*tau),sin(t*tau)),grid);
  v.line(a,b,...project(0,1),grid);v.line(a,b,a+.78*r,b+.3*r,grid);
  const P=project(cos(x*d),y),base=project(cos(x*d),0);
  dashed(P,base,dim);v.arrow(a,b,...project(1,0),gold,3);v.arrow(a,b,...P,ice);
  v.star(...P,3.5,ice);v.circle(...project(1,0),5,gold);
  read('Height difference',number(y));
});
scene('lie',2,'The chord between two snapshots approaches the vertical tangent as the time gap shrinks.',({v,a,b,r,p,arc,dashed,read},x,y)=>{
  v.circle(a,b,r,grid);arc(0,x,1,ice);
  const P=p(0),Q=p(x);
  v.line(...P,P[0],b-r,dim);v.line(a,b,...Q,grid);dashed(Q,[P[0],Q[1]]);
  v.arrow(...P,...Q,gold);v.star(...P,3,gold);v.star(...Q,3,ice);
  read('Rise per second',number(y,3));
});
scene('lie',3,'Gold tangent steps drift outside the cyan quarter-circle of exact rotation.',({v,a,b,r,read},x,y)=>{
  const n=Math.round(x),step=PI/(2*n),u=r*1.08,A=a-u*.59,B=b+u*.72;
  v.path(t=>point(A,B,u,PI*t/2),ice,2.9);
  v.line(A,B,A+u,B,grid);v.line(A,B,A,B-u,grid);
  let U=1,V=0;
  for(let j=0;j<n;j++){
    const X=U-step*V,Y=V+step*U;
    v.line(A+u*U,B-u*V,A+u*X,B-u*Y,gold,1.45);v.circle(A+u*X,B-u*Y,2,gold,true);
    U=X;V=Y;
  }
  v.star(A+u*U,B-u*V,3.5,gold);v.star(A,B-u,3,ice);
  read('Squared length',number(y,3));
});
function lifted({v,w,h,read},x,y) {
  const r=min(w*.185,h*.305),b=h*.46;
  for(const [j,label] of ['Frame','Lift'].entries()){
    const a=w*(.255+j*.49),t=x*d/(j+1),col=j?gold:ice;
    v.dial(a,b,r);v.line(a,b,a+r,b,dim);v.hand(a,b,r*.83,t,col);
    v.text(label,a,b+r+16,col,12);
  }
  read('Real coordinate',number(y));
}
scene('lie',7,'Compare the frame on the left and its quaternion lift on the right during two revolutions.',lifted);

function area({v,a,b,r,polygon,read},x,y) {
  const s=r/3,t=x*d,A=a-s,B=b,H=B-3*s*sin(t),X=A+3*s*cos(t);
  for(let i=-4;i<=4;i++)v.line(a+i*s,b-3*s,a+i*s,b+3*s,faint);
  for(let j=-3;j<=3;j++)v.line(a-4*s,b+j*s,a+4*s,b+j*s,faint);
  const col=y<0?rose:gold;
  polygon([[A,B],[A+2*s,B],[X+2*s,H],[X,H]],y<0?'#ff907e34':'#ffda9340',col);
  for(let i=1;i<6;i++) {
    const u=i/6;
    v.line(A+2*s*u,B,X+2*s*u,H,col+'5c');
  }
  v.path(t0=>point(A,B,s*.52,t*t0),col,1.6);
  v.arrow(A,B,X,H,col,2.6);v.arrow(A,B,A+2*s,B,ice,3);v.star(A,B,3,ice);
  read('Oriented area',number(y),col);
}
scene('clifford',0,'The two arrows span a parallelogram whose shading changes when the sweep reverses.',area);
scene('clifford',1,'Each tile pair advances one quarter-turn in the plane of scalar and bivector coefficients.',({v,a,b,r,dial,p,read},x,y)=>{
  dial();
  for(let j=0;j<4;j++)v.circle(...p(j*PI/2,.83),3,dim,true);
  v.hand(a,b,r*.83,x*PI/2,ice);
  v.star(a+r*.83*roundZero(y),b,3,gold);read('Scalar part',number(y));
});
function roundZero(t) {return abs(t)<1e-12?0:t;}
scene('clifford',2,'A circular or hyperbolic curve shows how the two coefficients of the plane exponential fit together.',({v,a,b,r,axes,read},x,y)=>{
  axes();
  if(y<0) v.circle(a,b,r*.8,ice,false,2.5);
  else v.path(t=>pointHyperbola(a,b,r*.64,(2*t-1)*1.1),gold,2.5);
  read('Plane square',y<0?'−1   ·   circle':'+1   ·   hyperbola');
});
function pointHyperbola(a,b,r,t){return [a+r*Math.cosh(t),b-r*Math.sinh(t)];}
scene('clifford',3,'The original and reversed products have opposite plane components but the same distance from zero.',({v,a,b,r,axes,read},x,y)=>{
  axes();
  const X=a+r*.4,Y=b-x*r*.2;
  v.circle(a,b,sqrt(y)*r*.2,grid);v.arrow(a,b,X,Y,ice);v.arrow(a,b,X,2*b-Y,gold);
  read('Squared length',number(y));
});
scene('clifford',4,'The two lines are mirrors and the gold arrow records the final direction of a pencil that began pointing right.',({v,a,b,r,p,arc,read},x,y)=>{
  v.circle(a,b,r,faint);v.line(...p(0,-1),...p(0),dim,2);
  v.line(...p(x*d,-1),...p(x*d),ice,2);arc(0,y*d,.52,gold,2);
  v.arrow(a,b,...p(y*d,.84),gold,2.7);v.star(...p(y*d,.84),3,gold);read('Pencil turn',degrees(y));
});
scene('clifford',6,'A gold chord joins the starting rotor to the current rotor on its half-angle circle.',({v,a,b,r,p,dial,read},x,y)=>{
  dial();v.hand(a,b,r,x*d/2,ice);v.line(...p(0),...p(x*d/2),gold,2.7);
  v.star(...p(0),4,gold);read('Chord length',number(y));
});

// Local frames and changing bonds
scene('primitive',0,'The white zero mark turns under a fixed gold arrow while the link corrects its local reading.',({v,w,h,read},x,y)=>{
  const l=w*.245,r=min(w*.184,h*.305),u=w-l,b=h*.44;
  v.dial(l,b,r);v.dial(u,b,r);
  for(const [a,t,col] of [[l,d*x,gold],[u,0,blue]]){
    v.line(...point(a,b,r*.87,t),...point(a,b,r*1.09,t),chalk,3.6);
    v.path(s=>point(a,b,r*.55,t+(a===l?PI/3-t:0)*s),col,2);
    v.hand(a,b,.81*r,a===l?PI/3:0,col);
    v.text(a===l?degrees(60-x):'0°',a,b+r+23,col,14);
  }
  v.arrow(l+r+9,b,u-r-9,b,ice,2);
  read('Link correction',degrees(y));
});
scene('primitive',1,'The transported arrow casts a signed gold shadow along the receiving direction.',({dial,dotAngle,read},x,y)=>{
  dial();dotAngle(x*d);read('Scalar score',number(y));
});
scene('primitive',2,'The lower pair stays aligned while the two sloping links fade at a right angle and turn pink for opposition.',({v,w,h,a,read},x,y)=>{
  const s=min(w*.295,h*.35),B=h*.76,r=h*.14,P=[[a-s,B],[a+s,B],[a,h*.25]],score=cos(x*d);
  v.line(...P[0],...P[1],ice,4);
  for(let i=0;i<2;i++)v.line(...P[i],...P[2],abs(score)<.03?grid:score<0?rose:ice,1+3*abs(score));
  for(const [j,[X,Y]] of P.entries()){
    v.circle(X,Y,r,navy,true);v.dial(X,Y,r);v.hand(X,Y,.79*r,j===2?x*d:0,j===2?gold:ice);
  }
  read('Ordered energy',number(y));
});
scene('primitive',3,'With a stale link the blue shadow falls short of the correct eastward tip by the gold segment.',({v,a,b,r,p,dial,dashed,read},x,y)=>{
  dial();const tip=p(x*d,.91),base=[tip[0],b];
  v.hand(a,b,r*.91,x*d,ice);dashed(tip,base,dim);v.line(...base,...p(0,.91),gold,4);
  v.star(...p(0,.91),3,gold);read('Extra cost',number(y));
});
scene('primitive',4,'The imaginary part traces a horizontal circle viewed from above and gold marks its first component.',({v,a,b,r,dial,dotAngle,read},x,y)=>{
  dial();v.circle(a,b,.88*r,grid);dotAngle(d*x);read('First component',number(y));
});
scene('primitive',5,'The white real contribution stays at one quarter while the coloured imaginary contribution can reverse.',({v,a,b,w,read},x,y)=>{
  const unit=w*.45,start=a-unit*.25,end=start+unit*y;
  v.line(start,b-43,start,b+43,grid);v.line(a,b-17,a,b+17,dim);
  v.arrow(start,b-17,a,b-17,chalk,3);v.arrow(a,b+17,end,b+17,y<.25?rose:ice,3);
  v.star(end,b+17,3.7,gold);v.text('Real',start+unit*.125,b-38,chalk,12);
  v.text('Imaginary',a,b+40,dim,12);read('Combined score',number(y));
});
const response=k=>geometry.primitive[6].fn(k)+.4*k;
function bonds({v,w,h,read},x,y,mean=false) {
  const X=k=>w*(.12+.76*k/(mean?2:3)),Y=f=>h*(.84-.69*f/(mean?.76:1.22));
  v.line(X(0),Y(0),X(0),h*.13,grid);v.line(X(0),Y(0),w*.88,Y(0),grid);
  v.path(t=>[X(t*(mean?2:3)),Y(response(t*(mean?2:3)))],ice,2.7);
  if(mean){
    for(const k of [1-x,1+x])v.star(X(k),Y(response(k)),4,ice);
    v.line(X(1-x),Y(response(1-x)),X(1+x),Y(response(1+x)),gold,2);
  } else v.line(X(0),Y(0),X(3),Y(1.2),gold,2);
  const k=mean?1:x,A=response(k);
  v.line(X(k),Y(A),X(k),Y(A-y),chalk,2.7);
  v.star(X(k),Y(A),4,ice);v.star(X(k),Y(A-y),3,gold);
  read(mean?'Excess from grouping':'Drift',number(y,4));
}
scene('primitive',6,'Compare the curved cyan response with the straight gold cost at the chosen bond strength.',bonds);
scene('primitive',7,'The bead must cross the vertical mark at four for the aligned rule to sustain a positive balance.',({v,w,b,read},x,y)=>{
  const X=n=>w*(.12+.152*n),col=y>0?ice:rose;
  v.line(X(0),b,X(5),b,grid,3);v.line(X(4),b-36,X(4),b+12,chalk,2);
  for(let i=0;i<=5;i++) v.text(String(i),X(i),b+26,dim,12);
  v.line(X(4),b,X(5*x),b,col,4);v.star(X(5*x),b,5,col);
  v.text('5 × alignment',w*.38,b-35,chalk,12);
  read('Margin',number(y),col);
});

// Scale
scene('scale',0,'Two gold cuts split the ring into equal groups while the edge numbers show the cost that crosses the boundary.',({v,a,b,p,read},x,y)=>{
  const unit=PI/4,j=Math.round(x)-1;
  for(let i=0;i<8;i++){
    const across=(i-j)%4===0,col=across?gold:(i-j+8)%8<4?ice:blue;
    const left=p(unit*(i-.5),.87),right=p(unit*(i+.5),.87);
    v.line(...left,...right,col,1.2+i*.38);
    if(across) v.line(...p(unit*i,.62),...p(unit*i,.98),gold,3);
    v.text(String(i+1),...p(unit*i,1.12),across?gold:dim,13);
  }
  for(let i=0;i<8;i++) v.star(...p(unit*(i+.5),.87),4.4,(i-j+8)%8<4?ice:blue);
  v.text(String(36-y),a,b-8,chalk,18);v.text('inside',a,b+10,dim,11);
  read('Across cuts',String(j+1)+' + '+(j+5)+' = '+number(y));
});
scene('scale',1,'The gold mean shrinks as equal groups pull apart and the distance from either tip to the mean grows.',({v,a,b,r,p,dial,dashed,read},x,y)=>{
  dial();const t=d*x/2,U=p(t,.9),V=p(-t,.9);
  dashed(U,V,dim);v.hand(a,b,r*.9,t,ice);v.hand(a,b,r*.9,-t,blue);
  v.line(a,b,U[0],b,gold,3);v.star(U[0],b,4,gold);read('Squared spread',number(y));
});
scene('scale',2,'The left pair cancels at every turn but the two gold boundary arrows can agree or oppose each other.',({v,w,b,h,read},x,y)=>{
  const s=min(w*.092,h*.2);
  v.line(w/2,b-2*s,w/2,b+2*s,dim);v.line(w*.37,b,w*.63,b,y>=0?ice:rose,2+2*abs(y));
  for(const [i,t] of [PI+x*d,x*d,0,0].entries()){
    const X=w*(.14+.24*i);
    v.circle(X,b,s,navy,true);v.dial(X,b,s);v.hand(X,b,s*.82,t,i===0||i===3?blue:gold);
  }
  v.text('Zero mean',w*.255,b+s+23,dim,12);v.text('East',w*.745,b+s+23,dim,12);
  read('Missed alignment',number(y));
});
scene('scale',3,'The gold chord averages the two responses while the cyan point evaluates their mean strength.',(v,x,y)=>bonds(v,x,y,true));
scene('scale',4,'For the same total extension the gold spring takes a larger share of the stretch as it softens.',({v,w,b,read},x,y)=>{
  let left=.08*w;
  for(let i=0;i<4;i++){
    const share=y/(i===3?x:4),len=(.1+.44*share)*w,col=i===3?gold:ice;
    v.path(t=>[left+t*len,b+13*sin(t*12*PI)],col,1.45,168);
    v.star(left,b,3.5,chalk);v.line(left,b+34,left+.1*w,b+34,dim);
    v.line(left+.1*w,b+34,left+len,b+34,col,3.5);
    left+=len;
  }
  v.star(left,b,3.5,gold);v.line(.08*w,b-31,.08*w,b+21,dim,2);v.line(left,b-31,left,b+21,dim,2);
  read('Chain stiffness',number(y,3));
});
scene('scale',5,'The full uncertainty band around the gold prediction must stay above the white threshold.',({v,w,b,read},x,y)=>{
  const X=n=>w*(.5+1.48*(n-.62)),col=y>0?ice:rose;
  v.line(.08*w,b,.92*w,b,grid);v.line(X(.50),b-35,X(.50),b+35,chalk,2);
  v.line(X(.62-x),b,X(.62+x),b,col,7);
  for(const s of [-1,1])v.line(X(.62+s*x),b-10,X(.62+s*x),b+10,col,2);
  v.star(X(.62),b,5,gold);v.text('0.50',X(.50),b+47,chalk,12);
  v.text('0.62',X(.62),b-39,gold,12);read('Clearance',number(y),col);
});
scene('scale',6,'Disc area shows the fraction of the fitted correlation left after doubling the distance.',({v,w,h,read},x,y)=>{
  const r=min(w*.157,h*.315);
  for(const [i,f] of [1,y].entries()){
    const X=w*(.27+.46*i),Y=h*.445,col=i?gold:ice;
    v.circle(X,Y,r,grid);v.circle(X,Y,r*sqrt(f),col+'55',true);v.circle(X,Y,r*sqrt(f),col,false,2);
    v.text(i?'Twice as far':'Start',X,Y+r+19,col,12);
  }
  read('Fraction left',number(100*y,2)+'%');
});
scene('scale',7,'Both invented margins must extend to the right of zero and the smaller one sets the joint clearance.',({v,w,b,read},x,y)=>{
  const X=n=>w*(.41+.48*n);
  v.line(X(0),b-52,X(0),b+52,grid);
  for(const [i,u] of [.2,x-1].entries()){
    const Y=b-24+48*i,col=u<=0?rose:u===y?gold:ice;
    v.line(X(0),Y,X(u),Y,col,4);v.star(X(u),Y,4,col);
    v.text(i?'Lifetime':'Force',X(0)-9,Y-16,dim,12,'right');
  }
  read('Smaller margin',number(y));
});

// In the commutator, rotate about room axes. Undo in the original order.
scene('lie',4,'Compare the cyan cube after the four turns with its faint outline before the first turn.',({v,a,b,r,read},x,y)=>{
  const tilt=([u,t,s],k)=>[u,cos(k)*t-sin(k)*s,sin(k)*t+cos(k)*s];
  const yaw=([u,t,s],k)=>[cos(k)*u-sin(k)*s,t,sin(k)*u+cos(k)*s];
  const view=V=>{
    const [U,H]=tilt(yaw(V,.58),-.53);
    return [a+.59*r*U,b-.59*r*H];
  };
  for(const k of [0,x]){
    const corners=Array.from({length:8},(_,i)=>{
      const V=[1,2,4].map(bit=>i&bit?1:-1);
      return view(yaw(tilt(yaw(tilt(V,k),k),-k),-k));
    });
    for(const [i,P] of corners.entries()) for(const bit of [1,2,4]) {
      if(!(i&bit))v.line(...P,...corners[i|bit],k?ice:dim,k?1.7:1);
    }
    v.star(...corners[7],3.5,k?gold:dim);
  }
  read('Residual angle',number(y,4)+' rad');
});
scene('lie',5,'From above, the two unit axes sweep a signed area equal to the vertical component of their cross product.',({v,a,b,r,polygon,read},x,y)=>{
  const u=.79*r,X=a-u*(1+cos(d*x))/2,Y=b+u*y/2,P=[X+u*cos(d*x),Y-u*y];
  const c=y<0?rose:gold;
  polygon([[X,Y],[X+u,Y],[P[0]+u,P[1]],P],c+'40',c);
  v.arrow(X,Y,X+u,Y,ice);v.arrow(X,Y,...P,c);v.star(X,Y,3,chalk);
  read('Vertical bracket',number(y),c);
});
scene('lie',6,'Each arrow represents a pair of quaternion coordinates and each shaded disc shows its squared length by area.',({v,w,h,read},x,y)=>{
  const r=min(w*.189,h*.306),b=.446*h,t=d*x/2;
  for(const [i,[u,z]] of [[cos(t),sin(t)/3],[2*sin(t)/3,2*sin(t)/3]].entries()){
    const a=w*(.26+.48*i),col=i?gold:ice;
    v.dial(a,b,r);v.circle(a,b,r*Math.hypot(u,z),col+'44',true);
    v.arrow(a,b,a+r*u,b-r*z,col,2.2);
    v.text(i?'Second pair':'First pair',a,b+r+19,col,12);
  }
  read('Second weight',number(y,3));
});
scene('clifford',5,'The product points left for equal plane units and its vertical shadow gives the third plane component.',({v,a,b,r,dial,dashed,read},x,y)=>{
  dial();
  const P=point(a,b,.9*r,PI-x*d),T=[a,P[1]];
  dashed(P,T,dim);v.arrow(a,b,...P,ice);v.line(a,b,...T,gold,3);v.star(...T,3,gold);
  read('Third plane',number(y));
});
