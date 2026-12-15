// Each picture represents one choice of the slider. Time belongs to the studio.
import {ice,blue,grid,gold,chalk} from '../physics/observatory.js';
import inquiry from './inquiry.js';
const {PI,sin,cos,exp,abs,sqrt,min,max,round}=Math,tau=2*PI;
const dim='#a3bed0',line='#345065',rose='#ffae98',ink='#081925';
const n=(u,p=2)=>Number(u.toFixed(p)).toString().replace('-','−'),percent=u=>n(u*100,2)+'%';
const loc=(X,Y,r,t)=>[X+r*cos(t),Y-r*sin(t)];
const drawings={};
function add(id,i,description,draw) {
  (drawings[id]??={})[i]={description,draw};
}
export function caption(id,i) {return drawings[id]?.[i]?.description||'';}
export function illustrate(v,id,i,x,y) {
  const spec=drawings[id]?.[i];
  if(!spec||v.w<1||v.h<1)return;
  const {ctx}=v,wide=v.w>=475,w=wide?v.w*.61:v.w,h=wide?v.h:v.h-34;
  const a=w/2,b=h/2,r=min(h*.39,w*.34);
  const label=(txt,X,Y,c=dim,size=12)=>v.text(txt,X,Y,c,size);
  function read(name,num,col=gold){
    if(wide){
      v.line(w,b-36,w,b+36,line);
      label(name,(v.w+w)/2,b-18,dim);label(num,(v.w+w)/2,b+12,col,21);
    } else label(name+'   ·   '+num,a,v.h-17,col,13);
  }
  function box(X,Y,W,H,color){ctx.fillStyle=color;ctx.fillRect(X,Y,W,H);}
  function bar(X,Y,W,H,f,color,empty=line){
    box(X,Y-H/2,W,H,empty);box(X,Y-H/2,W*f,H,color);
  }
  function dot(X,Y,col,size=5){
    v.circle(X,Y,size*1.8,ink,true);v.circle(X,Y,size*1.55,col);v.star(X,Y,size,col);
  }
  function axis(X,Y,U,V,ticks){
    v.line(X,Y,U,V,grid);
    for(let j=0;j<=ticks;j++){
      const xx=X+(U-X)*j/ticks,yy=Y+(V-Y)*j/ticks;
      v.line(xx-3*(Y!==V),yy-3*(X!==U),xx+3*(Y!==V),yy+3*(X!==U),grid);
    }
  }
  ctx.save();
  try{spec.draw({v,w,h,a,b,r,read,label,box,bar,dot,axis},x,y);}
  finally{ctx.restore();}
}

// Graphs and networks
add('networks',0,'Every thread touches the central peg and its width records its weight, with no gold thread at zero.',({v,a,b,r,read,label,dot},x,y)=>{
  for(const [i,z] of [1,2,x].entries()){
    const t=PI/2+i*tau/3,P=loc(a,b,r*.8,t),col=i===2?gold:ice;
    if(z>0)v.line(a,b,...P,col,z*2.6);
    dot(...P,col);label(n(z),...loc(a,b,r*1.13,t),col);
  }
  dot(a,b,chalk,6);read('Total weight',n(y));
});
add('networks',1,'The thicker thread pulls twice as strongly per unit of height and the gold arrow shows the combined tug.',({v,w,h,a,dot,label,axis,read},x,y)=>{
  const Y=z=>h*(.5-(z-2)*.122);
  axis(w*.1,Y(-1),w*.1,Y(5),6);
  for(const [z,q] of [[1,.21],[4,.79]]){
    v.line(a,Y(x),w*q,Y(z),ice,z===1?1.6:3.2);
    dot(w*q,Y(z),ice);label(String(z),w*q,Y(z)+21);
  }
  if(y)v.arrow(a,Y(x),a,Y(x)-y*h*.057,gold,3);
  dot(a,Y(x),gold);read('Net pull',n(y));
});
add('networks',2,'Each spoke samples a cosine wave on the same twelve sites, outside or inside the reference ring.',({v,a,b,r,read},x,y)=>{
  v.circle(a,b,r*.74,grid);
  const P=j=>loc(a,b,r*(.74+.31*cos(j*x*tau/12)),j*tau/12);
  for(let j=0;j<12;j++){
    v.line(...P(j),...P(j+1),ice,1.5);
    v.line(...loc(a,b,r*.74,j*tau/12),...P(j),dim,2);
    v.star(...P(j),3.4,cos(j*x*tau/12)>=0?gold:blue);
  }
  read('Eigenvalue',n(y,3));
});
add('networks',3,'Each column moves as a pair, so the gold links alone resist their opposite motion.',({v,a,b,r,read,dot},x,y)=>{
  for(const s of [-1,1]){
    if(x>0)v.line(a-.66*r,b+s*.66*r,a+.66*r,b+s*.66*r,gold,4*x);
    v.line(a+s*.66*r,b-.66*r,a+s*.66*r,b+.66*r,ice,4);
  }
  for(const s of [-1,1]) for(const t of [-1,1]){
    const X=a+s*.66*r,Y=b+t*.66*r;
    v.arrow(X,Y,X+s*r*.56,Y,blue);dot(X,Y,s<0?blue:ice);
  }
  read('Slow eigenvalue',n(y));
});
add('networks',4,'The lower link thickens as it adapts while the fixed control above keeps its starting weight.',({v,w,h,a,read,dot,label},x,y)=>{
  for(const [i,u] of [1,1+y].entries()){
    const Y=h*(.34+.41*i),col=i?gold:ice;
    label((i?'Adapting   ':'Fixed   ')+n(u,3),a,Y-24,col);
    v.line(.2*w,Y,.8*w,Y,col,u*5);dot(.2*w,Y,col);dot(.8*w,Y,col);
  }
  read('Extra strength',n(y,3));
});

// Dynamics and stability
add('stability',0,'The gold bead follows the local arrows, towards the outer resting points and away from the middle one.',({v,w,b,read,axis,label},x,y)=>{
  const X=u=>w*(.5+.248*u);
  axis(X(-1.6),b,X(1.6),b,16);
  for(const z of [-1,0,1]){
    v.circle(X(z),b,5,z===0?rose:ice,z!==0);
    label(n(z),X(z),b+25);
  }
  for(const j of [-7,-4,-2,2,4,7]){
    const u=j/4.6,S=Math.sign(u-u**3)*w*.041;
    v.arrow(X(u)-S,b-30,X(u)+S,b-30,u<0?blue:ice);
  }
  v.star(X(x),b,5,gold);
  label(y===0?'At rest':y>0?'Moving right':'Moving left',w/2,b+52,gold);
  read('Velocity',n(y,3));
});
add('stability',1,'Near the centre the cyan curve hugs the white tangent and the gold error almost disappears.',({v,w,h,a,b,read},x,y)=>{
  const X=u=>a+.68*w*u,Y=u=>b-.18*h*u,F=u=>-2*u-3*u*u-u**3;
  v.line(.09*w,b,.91*w,b,line);v.line(a,.09*h,a,.91*h,line);
  v.line(X(-.6),Y(1.2),X(.6),Y(-1.2),chalk,1.5);
  v.path(t=>[X(1.2*t-.6),Y(F(1.2*t-.6))],ice,2.6);
  v.line(X(x),Y(-2*x),X(x),Y(F(x)),gold,3);
  v.star(X(x),Y(F(x)),4,gold);read('Signed error',n(y,4));
});
add('stability',2,'The centre loses stability as the parameter becomes positive and two attracting states emerge.',({v,w,a,b,read,label,axis},x,y)=>{
  const X=z=>a+w*z*.19;
  axis(X(-2),b,X(2),b,8);
  if(x>0)v.circle(a,b,5,rose,false,2);
  for(const s of [-1,1]){
    for(let j=1;j<=6;j++){
      const q=s*j/3,u=X(q),force=x*q-q**3;
      if(abs(force)>.00001)v.arrow(u,b-29,u+.05*w*Math.sign(force),b-29,dim,1.6);
    }
    if(y||s===1)v.star(X(s*y),b,5,s===1?gold:ice);
  }
  label(x<=0?'One resting point':'Two attractors',a,b+38,chalk);
  read('Attracting branch',n(y));
});
add('stability',3,'Starting at the gold bead, the cyan path tracks one turn of the exact radial flow towards the unit circle.',({v,a,b,r,read},x,y)=>{
  const u=.53*r;
  v.dial(a,b,u);
  const P=t=>loc(a,b,u*x/sqrt(x*x+(1-x*x)*exp(-2*t)),t);
  v.path(t=>P(tau*t),ice,2.4,196);
  if(x>0)v.arrow(...P(1.38),...P(1.6),ice);
  v.star(...P(0),4.5,gold);read('Radial speed',n(y,3));
});
add('stability',4,'Heights use a compressed logarithmic scale to show both wells, with a bead balanced at the summit staying put.',({v,w,h,read},x,y)=>{
  const X=u=>w*(.5+.207*u),Y=z=>h*(.86-.23*Math.log1p(2*z));
  const P=u=>[X(u),Y((u*u-1)**2)];
  v.path(t=>P(4*t-2),ice,2.3,180);
  for(const s of [-1,1]) v.circle(...P(s),6,ice);
  if(x!==0)v.path(t=>P(x+t*(Math.sign(x)-x)),gold,3);
  v.star(...P(x),5,gold);read('Well height',n(y));
});
add('stability',5,'Each intersection of the gold drive line with the cyan curve is a possible resting state.',({v,w,h,b,read},x,y)=>{
  const X=z=>w*(.5+.276*z),Y=z=>b-h*.28*z;
  v.line(w*.08,b,w*.92,b,line);
  v.path(t=>{const u=2.8*t-1.4;return [X(u),Y(u**3-u)];},ice,2.4);
  v.line(w*.08,Y(y),w*.92,Y(y),gold,1.7);
  const disc=4-3*x*x;
  if(disc>=0)for(const s of [-1,1])v.circle(X((-x+s*sqrt(disc))/2),Y(y),5,chalk);
  v.star(X(x),Y(y),4,gold);read('Holding force',n(y,3));
});

// Counting and probability
add('probability',0,'Each square is an ordered pair, with the unavailable diagonal crossed out and two blues highlighted.',({v,w,h,a,b,box,read},x,y)=>{
  const q=min(w*.077,h*.082);
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
    const X=a+q*(i-5),Y=b+q*(j-5);
    if(i===j)v.line(X,Y,X+q*.77,Y+q*.77,dim);
    else box(X,Y,.8*q,.8*q,i<x&&j<x?blue:line);
  }
  read('Blue pairs out of 90',n(round(y*90)));
});
add('probability',1,'Only tiles with white marks remain possible once the mark is known.',({v,a,b,w,label,box,read},x,y)=>{
  const q=min(w*.148,b*.72);
  for(let j=0;j<10;j++){
    const X=a+(j%5-2)*q,Y=b+q*(Math.floor(j/5)-.5),c=j<8?blue:rose,mark=j>=8||j<x;
    box(X-.37*q,Y-.37*q,.74*q,.74*q,mark?c+'cc':c+'28');
    if(mark)v.circle(X,Y,4,chalk,true);
  }
  label(x+' blue out of '+(x+2)+' marked',a,b+q+16);read('Conditional chance',percent(y));
});
add('probability',2,'The gold pivot balances two outcomes whose disc areas represent their probabilities.',({v,w,b,r,read,label},x,y)=>{
  const X=z=>w*(.14+.09*(z-2));
  v.line(X(2),b+6,X(10),b+6,dim,3);
  for(const [z,f,c] of [[2,1-x,ice],[10,x,blue]]){
    const q=min(r*.34,w*.095)*sqrt(f);
    v.circle(X(z),b+4-q,q,c,true);label(String(z),X(z),b+43,c,14);
  }
  const u=X(y);
  v.line(u,b+8,u-12,b+29,gold,2);v.line(u,b+8,u+12,b+29,gold,2);v.line(u-12,b+29,u+12,b+29,gold,2);
  read('Expected score',n(y));
});
add('probability',3,'Each light is a new independent world and the gold span measures one standard error on either side of the mean.',({v,w,h,a,r,b,label,read},x,y)=>{
  const q=min(w*.11,h*.097),B=h*.824;
  for(let j=0;j<36;j++){
    const X=a+q*(j%6-2.5),Y=h*.113+q*Math.floor(j/6);
    if(j<x)v.star(X,Y,.195*q,ice);else v.circle(X,Y,.17*q,grid);
  }
  v.line(w*.12,B,w*.88,B,grid);v.line(a,B-11,a,B+11,chalk);
  v.line(a-y*w*.19,B,a+y*w*.19,B,gold,3);
  read('Standard error',n(y,3));
});
add('probability',4,'The blue area counts the remaining chance of no alarms as each independent test takes its share.',({v,w,b,a,label,bar,read},x,y)=>{
  const left=w*.098,W=w*.804;
  bar(left,b,W,29,1-y,blue,rose);
  for(let j=1;j<x;j++){
    const X=left+W*.95**j;v.line(X,b-15,X,b+15,ink);
  }
  label('None   '+percent(1-y),a,b-36,blue);
  label('One or more   '+percent(y),a,b+36,rose);
  read('False alarm risk',percent(y),rose);
});
add('probability',5,'Each bar counts equally likely coin sequences and the pink marks flag the tails outside two to eight heads.',({v,w,h,label,box,read},x,y)=>{
  const q=w*.079,B=h*.755;
  for(let i=0;i<=10;i++){
    const X=w/2+(i-5)*q,f=inquiry.probability[5].fn(i),c=i<2||i>8?rose:ice;
    box(X-q*.38,B,.76*q,-f*h*2.43,i===x?gold:c);
    if(i===x)v.star(X,B-f*h*2.43,3.5,gold);
    label(String(i),X,B+17,c,11);
  }
  read('Sequences out of 1,024',n(round(y*1024)));
});

// Thermal physics
add('thermal',0,'Read across each row to see one possible spin pattern, with up spins in gold and down spins in blue.',({v,a,b,w,h,label,read},x,y)=>{
  const q=min(w*.093,h*.178),rows=min(4,y);
  let j=0;
  for(let mask=0;mask<256&&j<rows;mask++){
    if(mask.toString(2).split('1').length-1!==x)continue;
    const Y=b+q*(j-(rows-1)/2)-10;
    for(let k=0;k<8;k++){
      const X=a+(k-3.5)*q,s=mask&(1<<k)?1:-1;
      v.arrow(X,Y+s*q*.31,X,Y-s*q*.31,s===1?gold:blue,2.2);
    }
    j++;
  }
  label(rows+' of '+round(y)+' shown',a,h*.9);read('Arrangements',n(round(y)));
});
add('thermal',1,'The upper and lower bars share one unit of probability as the bath warms.',({w,h,bar,label,read},x,y)=>{
  for(const [j,f] of [y,1-y].entries()){
    const Y=h*(.36+.4*j),c=j===0?gold:ice;
    bar(w*.13,Y,w*.74,15,f,c);
    label(j===0?'Upper level':'Lower level',w/2,Y-24,c);
  }
  read('Upper population',y<.00005?n(y*1e9)+' in a billion':percent(y));
});
add('thermal',2,'The fixed energy gap in blue competes with a growing gold allowance for four ways to occupy the upper group.',({v,w,h,bar,label,read},x,y)=>{
  for(const [j,f] of [2,2-y].entries()){
    const Y=h*(.35+.4*j),c=j?gold:blue;
    bar(w*.13,Y,w*.74,14,f/5.55,c);
    label(j?'Temperature × entropy':'Energy gap',w/2,Y-24,c);
  }
  read('Free energy gap',n(y,3));
});
add('thermal',3,'The heights mark correlations along a row of sites and the cursor measures separation from the first site.',({v,w,h,b,read,label},x,y)=>{
  const X=j=>w*(.09+.041*j),B=h*.77;
  v.line(X(0),B,X(20),B,grid);
  for(let j=0;j<=20;j++){
    const Y=B-.58*h*exp(-j/3),col=j===x?gold:ice;
    v.line(X(j),B,X(j),Y,col,2);
    v.star(X(j),Y,j===x?3.6:1.9,col);
  }
  label(x+' sites',w/2,B+20);read('Correlation',n(y,4));
});
add('thermal',4,'The moving circle counts opposite windings, skipping any core that lands on its rim.',({v,w,a,b,label,read},x,y)=>{
  const u=.081*w;
  v.line(w*.05,b,w*.95,b,grid);
  v.circle(a+x*u,b,1.5*u,gold+'14',true);v.circle(a+x*u,b,1.5*u,gold,false,2);
  for(const s of [-1,1]){
    const X=a+s*u,col=s===1?rose:ice,T=t=>loc(X,b,u*.63,-s*t);
    v.circle(X,b,.63*u,col);v.arrow(...T(-.38),...T(.2),col);
    label(s===1?'−':'+',X,b,col,16);
  }
  if(abs(x-1)===1.5||abs(x+1)===1.5)label('Core on rim',a,b+1.5*u+14);
  read('Display count',n(y));
});
add('thermal',5,'The incoming arrow represents supplied power and the outgoing arrow shows energy lost to friction.',({v,w,a,b,label,read},x,y)=>{
  const u=.35*w/8;
  v.circle(a,b,w*.073,grid,false,1.7);
  for(const [s,f,c,name] of [[-1,2*x,ice,'In'],[1,4,rose,'Out']]){
    const start=a+s*.083*w,end=start+s*f*u;
    if(f>0)v.arrow(s<0?end:start,b,s<0?start:end,b,c,3);
    label(name+'  '+n(f),a+s*w*.25,b-32,c);
  }
  v.star(a,b,4,gold);read('Net power',n(y));
});

// Proof and counterexample
add('lean',0,'Three equal groups of beads try to fill twelve places and pink beads show any excess.',({v,w,h,a,b,read,label},x,y)=>{
  const q=min(w*.078,h*.19);
  for(let j=0;j<3;j++)for(let k=0;k<10;k++){
    const X=a+q*(k-4.5),Y=b+(j-1)*q;
    v.circle(X,Y,q*.3,k<4?dim:line);
    if(k<x)v.star(X,Y,q*.16,k<4?ice:rose);
  }
  v.line(a-q,b-1.56*q,a-q,b+1.56*q,gold,2);
  label('Target 12',a-3*q,b-1.91*q,gold);
  read('Amount missing',n(y));
});
add('lean',1,'The same beads appear twice because the second addend contributes no beads.',({v,w,h,a,read,label},x,y)=>{
  for(const [j,s] of ['Before reduction','After reduction'].entries()){
    const Y=h*(.35+.4*j);
    label(s,a,Y-22);
    for(let k=0;k<10;k++){
      const X=w*(.14+.08*k);
      if(k<x)v.star(X,Y,4,j?gold:ice);else v.circle(X,Y,4,grid);
    }
  }
  read('Both values',n(y));
});
add('lean',2,'Equal inputs give the same two square areas, with side length equal to the magnitude after adding one.',({v,w,h,read,label,box},x,y)=>{
  const u=min(w*.083,h*.16),s=abs(x+1)*u;
  for(let i=0;i<2;i++){
    const X=w*(.278+i*.444)-s/2,Y=h*.755,c=i?gold:ice;
    label(i?'Second name':'First name',X+s/2,Y+19,c);
    box(X,Y,s,-s,c+'44');v.line(X,Y,X+s,Y,c,2);
    v.line(X,Y,X,Y-s,c,2);v.star(X+s,Y-s,3,c);
  }
  read('Each area',n(y,4));
});
add('lean',3,'Two distinct starting numbers land on the same point precisely when their common multiplier vanishes.',({v,w,b,a,label,read,axis},x,y)=>{
  const X=u=>a+.065*w*u;
  axis(X(-6),b,X(6),b,12);
  for(let j=1;j<=2;j++){
    const Y=b+(j===1?-40:40),U=X(j),V=X(j*x),col=j===1?ice:gold;
    v.arrow(U,Y,V,b,col);v.circle(U,Y,11,ink,true);label(String(j),U,Y,col,14);
    v.circle(V,b,3*j,col,j===1,2);
  }
  label('0',a,b+55);read('Product gap',n(y));
});
add('lean',4,'The upper bar gains exactly what the lower bar loses, so their difference changes twice as fast.',({w,a,h,bar,label,read},x,y)=>{
  for(const [j,f] of [2+x,3-x].entries()){
    const Y=h*(.35+.4*j),c=j?gold:ice;
    bar(w*.14,Y,w*.72,13,f/5,c);
    label((j?'Second clock   ':'First clock   ')+n(f),a,Y-22,c);
  }
  read('Rate of change of gap',n(y));
});
add('lean',5,'The coloured grid is the largest square tested and the dotted border marks the next untested one.',({v,w,h,a,b,read,box},x,y)=>{
  const u=min(w*.056,h*.066);
  for(let j=0;j<=x;j++)for(let k=0;k<=x;k++){
    const X=a+(k-x/2)*u,Y=b+(j-x/2)*u;
    if(k<x&&j<x)box(X-u*.42,Y-u*.42,u*.84,u*.84,ice);
    else v.circle(X,Y,1.5,gold,true);
  }
  read('Largest square tested',n(y));
});

// Choosing an experiment
function pair({v,w,h,a,b,read,label,axis},u,z,cap,name1,name2,title,value){
  const X=f=>w*(.12+.76*f/cap);
  axis(X(0),b,X(cap),b,cap);
  v.line(X(u),b,X(z),b,chalk,3);
  for(const [j,f] of [u,z].entries()){
    const Y=b+(j?1:-1)*.21*h,c=j?gold:ice;
    v.line(X(f),b,X(f),Y,c,1.5);v.star(X(f),b,4,c);
    label((j?name2:name1)+'   '+n(f),a,Y+(j?1:-1)*13,c);
  }
  read(title,n(value));
}
add('experiment',0,'The two predictions split apart as soon as the drive leaves either of their meeting points.',(g,x,y)=>pair(g,x,x*x,9,'Linear','Quadratic','Prediction gap',y));
add('experiment',1,'The cue and response point the same way, with three times the length on the lower track.',({v,w,a,h,label,read},x,y)=>{
  for(const [j,u] of [x,y].entries()){
    const Y=h*(.35+.4*j),c=j?gold:ice;
    label(j?'Response':'Cue',a,Y-21,c);
    v.line(w*.12,Y,w*.88,Y,line);
    v.star(a,Y,3,c);if(u)v.arrow(a,Y,a+.12*w*u,Y,c,3);
  }
  read('Response',n(y));
});
add('experiment',2,'Only two assignments keep every copy on one side, while the pink fraction counts all splits across both sets.',({w,b,a,read,label,bar},x,y)=>{
  const total=2**x;
  bar(w*.12,b,w*.76,27,y,rose,ice);
  label(n(total-2)+' split out of '+total,a,b-34,rose);
  label('2 together',a,b+34,ice);
  read('Leakage risk',percent(y));
});
add('experiment',3,'Both scores move along the same ruler with a constant distance of two between them.',(g,x,y)=>pair(g,3+x,5+x,8,'Control','Treated','Treated score',y));
add('experiment',4,'A divider separates the two groups and each filled circle is one success in the pooled record.',({v,w,a,b,label,read},x,y)=>{
  const X=i=>w*(.122+i*.084);
  for(let j=0;j<10;j++){
    const c=j<2?ice:gold,Z=X(j);
    v.circle(Z,b,w*.028,grid);
    if(j<x+2)v.star(Z,b,w*.021,c);
  }
  v.line(X(1.5),b-25,X(1.5),b+25,dim);
  label('2 of 2',X(.5),b-39,ice);label(x+' of 8',X(5.5),b-39,gold);
  label((x+2)+' of 10',a,b+38);
  read('Pooled fraction',percent(y));
});

// Testing research claims
add('research',0,'Halving the step halves each side of the square and leaves a quarter of the predicted error area.',({v,w,h,a,b,label,read,box},x,y)=>{
  const unit=min(w*.33,h*.61);
  for(let j=0;j<2;j++){
    const u=unit*x/(1+j),X=w*(.28+.44*j),Y=h*.75,c=j?gold:ice;
    label(j?'Half step':'Full step',X,Y+20,c);
    box(X-u/2,Y,u,-u,c+'66');v.line(X-u/2,Y,X+u/2,Y,c,2);v.star(X+u/2,Y-u,2.5,c);
  }
  read('Predicted error',n(y,5));
});
add('research',1,'At release the traces have equal height and only the gold trace subsequently fades.',({v,w,a,h,b,read,label,box},x,y)=>{
  for(const [j,u] of [1,1-y].entries()){
    const X=w*(.29+.42*j),Y=h*.78,H=u*h*.6,c=j?gold:ice;
    box(X-w*.105,Y,w*.21,-H,c+'62');v.line(X-w*.105,Y-H,X+w*.105,Y-H,c,2);
    label(j?'Relaxing':'Fixed',X,Y+19,c);
  }
  read('Gap',n(y,3));
});
add('research',2,'A unit of gain inside the system competes with the outward loss in pink crossing its boundary.',({v,w,a,b,r,label,read},x,y)=>{
  const R=min(.185*w,r*.87),X=.325*w,u=.23*w;
  v.circle(X,b,R,ice+'0f',true);v.circle(X,b,R,ice,false,1.6);
  v.glow(X,b,R,gold,.17);
  label('Gain',X,b-11,ice);label('+1',X,b+10,gold,19);
  const start=X+R*.86;
  if(x)v.arrow(start,b,start+x*u,b,rose,3);
  label('Loss  '+n(x),.706*w,b-28,rose);
  read('Net gain',n(y));
});
add('research',3,'Only the first row has a positive score and the gold line marks the mean across the retained rows.',({v,w,h,b,read,label,box},x,y)=>{
  const unit=w*.081,B=.79*h,Y=f=>B-.059*f*h,X=i=>w*.095+unit*i;
  box(X(0),Y(10),unit*x,B-Y(10),ice+'13');
  for(let j=0;j<10;j++){
    const A=X(j+.5),color=j<x?ice:grid;
    if(!j)v.line(A,Y(10),A,B,color,unit*.53);
    v.circle(A,B,3.8,color,true);
  }
  v.line(X(0),Y(y),X(x),Y(y),gold,2.8);
  label(x+' of 10 retained',w/2,B+19);
  read('Reported mean',n(y,3));
});
add('research',4,'The two lengths show the shares facing left and right while the gold arrow below gives their signed average.',({v,w,h,a,b,read,label},x,y)=>{
  const u=w*.366,Y=h*.34,B=h*.73;
  label('Left',w*.25,Y-20,blue);label('Right',w*.75,Y-20,ice);
  v.line(a-u,Y,a+u,Y,line);v.line(a-u,B,a+u,B,line);
  if(x<1)v.arrow(a,Y,a-u*(1-x),Y,blue,3);
  if(x>0)v.arrow(a,Y,a+u*x,Y,ice,3);
  v.star(a,Y,3,chalk);v.star(a,B,3,gold);
  if(y>0)v.arrow(a,B,a+u*(2*x-1),B,gold,3);
  label('Mean',a,B-21);
  read('Mean length',n(y));
});
