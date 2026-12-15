// Additional lenses on the same periodic sheet. Every mark is computed
// from an edge, square, first-tick observation or stored pair of positions.
import {caption,circle,dot,light,rim,stroke} from './glass.js';
import {W,H,TRAIL,short} from './pool.js';
import {centre,circulation,predictions} from './wake.js';

const mint='#80f9d7',gold='#ffcc80',ice='#daedff',mute='#a1b9d2';
const ink=x=>x>0?mint:x<0?gold:mute;
const fs=(w,h)=>Math.max(10,Math.min(13,w/33,h/21));
const magnitude=x=>Math.abs(x)<.0001&&x!==0?x.toExponential(2):String(+x.toPrecision(4));
const signed=x=>x===0?'0':(x>0?'+':'−')+magnitude(Math.abs(x));

function segment(c,x,y,X,Y,colour,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);stroke(c,colour,width);
}

// In cell coordinates. Both halves of a link across a seam belong to the
// same edge. Intensity compresses a large dynamic range on a *fixed* scale.
export function differences(c,s,px){
  const a=s.live.f,b=s.twin.f, bins=18;
  const paths=Array.from({length:2*bins},()=>new Path2D());
  const water=new Path2D();
  for(let i=0;i<a.count;i++){
    const x=i%W+.5,y=Math.floor(i/W)+.5;
    water.moveTo(x,y);water.lineTo(x+.24*Math.cos(a.phase[i]),y+.24*Math.sin(a.phase[i]));
    for(let v=0;v<2;v++){
      const delta=v?a.south[i]-b.south[i]:a.east[i]-b.east[i];
      if(delta===0)continue;
      const u=Math.sqrt(Math.abs(delta)/.3);
      const path=paths[(delta<0?bins:0)+Math.min(bins-1,Math.floor(bins*u))];
      const dx=1-v,dy=v;
      path.moveTo(x,y);path.lineTo(x+dx,y+dy);
      if(x+dx>W||y+dy>H){
        path.moveTo(x-W*dx,y-H*dy);path.lineTo(x+(1-W)*dx,y+(1-H)*dy);
      }
    }
  }
  c.save();
  c.globalCompositeOperation='lighter';
  for(const [width,strength] of [[1.6,.04],[.61,.11],[.135,.77]]){
    paths.forEach((path,j)=>{
      const m=((j%bins)+.5)/bins;
      c.strokeStyle=j<bins?'#54dfc3':'#ffa453';
      c.lineWidth=width*(.4+m)+.55*px;
      c.globalAlpha=strength*m;c.stroke(path);
    });
  }
  c.globalAlpha=.47;c.lineWidth=Math.max(.053,px);c.strokeStyle='#b6deff';c.stroke(water);
  c.restore();
}

export function windings(c,f,periodic,px){
  // A clockwise square is drawn about the point shared by its four sites.
  circulation(f,(x,y,n)=>periodic(c,x,y,1.4,()=>{
    const col=ink(n);
    light(c,x,y,1.35,col+'63');
    dot(c,x,y,.44,'#03131cda');
    circle(c,x,y,.43);stroke(c,col,Math.max(px,.071));
    const lw=Math.max(px,.075);
    segment(c,x-.2,y,x+.2,y,col,lw);
    if(n>0)segment(c,x,y-.2,x,y+.2,col,lw);
  }));
}

export function fieldKey(c,s,view,w,h){
  const f=fs(w,h),compact=w<380;
  if(h<68)return;
  let a,b;
  if(view==='echo'){
    a=compact?'+ STRONGER':'+ STRONGER HERE'; b=compact?'− WEAKER':'− WEAKER HERE';
  }else{
    const counts=circulation(s.live.f);
    a='+ '+counts.positive+' TURNS';b='− '+counts.negative+' TURNS';
  }
  const gap=Math.min(w*.21,120);
  const y=h-f*1.95;
  c.save();c.beginPath();c.roundRect(w/2-1.95*gap,y-1.17*f,3.9*gap,2.34*f,1.17*f);
  c.fillStyle='#020e1de8';c.fill();c.restore();
  caption(c,a,w/2-gap,y,f,mint);caption(c,b,w/2+gap,y,f,gold);
}

function compass(c,x,y,r,turned){
  light(c,x,y,r*2.5,'#3eaee04a');
  dot(c,x,y,r,'#081a28');
  circle(c,x,y,r);stroke(c,'#abd6f492',1);
  for(let j=0;j<32;j++){
    const a=j*Math.PI/16,u=Math.sin(a)*r,v=-Math.cos(a)*r,m=j%8===0?.73:.89;
    segment(c,x+u*m,y+v*m,x+u*.98,y+v*.98,j%8===0?ice:'#cfe5fa75',j%8===0?1.65:.8);
  }
  if(turned){
    c.beginPath();c.arc(x,y,r*.66,-Math.PI/2,0);stroke(c,mint+'ae',2);
    segment(c,x,y,x,y-r*.66,mute+'99',1);
  }
  const X=x+(turned?r*.66:0),Y=y-(turned?0:r*.66);
  segment(c,x,y,X,Y,ice,2);
  light(c,X,Y,r*.54,mint+'86');dot(c,X,Y,Math.max(2,r*.084),mint);dot(c,x,y,2,ice);
}

// Each readout shares a signed axis centred on zero. The thin ring is
// the prediction. The luminous pin is an independent water measurement.
function receiver(c,row,x,y,width,size,extent){
  const {name,predicted:p,actual:a}=row,col=ink(p);
  const half=width*.44;
  const project=k=>x+k/extent*half;
  light(c,x,y,width*.69,col+'1c');
  caption(c,name,x,y-size*2.25,size,col);
  caption(c,signed(p*1000),x,y-size*.83,size*1.14,ice);
  segment(c,x-half,y+size*.42,x+half,y+size*.42,'#88accc6d');
  const py=y+size*.42;
  for(const t of [-1,-.5,0,.5,1])segment(c,x+half*t,py-2,x+half*t,py+2,'#c0e1fa85');
  segment(c,x,py,project(p),py,col+'c0',2);
  dot(c,project(p),py,5,'#081724');circle(c,project(p),py,5);stroke(c,ice,1.3);
  if(a!==null){
    light(c,project(a),py,17,ink(a)+'ba');
    dot(c,project(a),py,2.7,ink(a));
    caption(c,signed(a*1000),x,y+size*1.88,size*1.14,ink(a));
  }
}

export function probeLens(c,s,w,h){
  const r=s.test, q=r?.q??centre(s.live.f);
  const rows=r?.readings??predictions(s.live.f,s.twin.f,q);
  const size=fs(w,h),cx=w/2,cy=h*.49;
  const seen=r?.peak!=null;
  const extent=Math.max(1e-12,...rows.flatMap(row=>[Math.abs(row.predicted),Math.abs(row.actual)]));
  const head=seen?'First step  ·  t '+(r.at+1):r?'Prediction  ·  t '+(r.at+1):'Before the turn';
  const key=seen?'○ predicted   ● measured   ·   mrad':'○ predicted   ·   milliradians';
  light(c,cx,cy,Math.min(w*.56,h*.86),'#104a6d55');
  rim(c,w,h,.42);
  // Split comparison panes and landscape phones can be very shallow.
  if(h<238||w<278){
    const sm=Math.max(8,Math.min(size,w/26,h/16));
    caption(c,head,cx,h*.1,sm,mute);
    rows.forEach(({name,predicted,actual},i)=>{
      const y=h*(.27+i*.16);
      caption(c,name,.15*w,y,sm,ink(predicted));
      caption(c,signed(predicted*1000),w*.40,y,sm,ice);
      caption(c,actual===null?'…':signed(actual*1000),w*.76,y,sm,ink(predicted));
    });
    caption(c,seen?'Plan  /  Read  ·  mrad':'Plan  ·  mrad',cx,h*.91,sm,mute);
    return;
  }
  const wide=w>h*1.46;
  const armX=Math.min(w*(wide?.258:.327),h*.72);
  const armY=h*.267;
  const width=Math.min(w*.28,armX*.76,193);
  const radius=Math.min(armY*.4,armX*.34,53);
  for(let i=1;i<=4;i++){
    c.beginPath();c.ellipse(cx,cy,armX*i/3,armY*i/3,0,0,2*Math.PI);
    stroke(c,'#80bff013',1);
  }
  const directions=[[0,-1],[1,0],[0,1],[-1,0]];
  for(const [j,[dx,dy]] of directions.entries()){
    const x=cx+dx*armX,y=cy+dy*armY;
    const col=ink(rows[j].predicted);
    const endX=x-dx*(.56*width),endY=y-dy*size*3.1;
    const m=Math.abs(rows[j].predicted)/extent;
    segment(c,cx,cy,endX,endY,col+'20',3+8*m);
    segment(c,cx,cy,endX,endY,col+'ac',1+1.8*m);
    receiver(c,rows[j],x,y,width,size,extent);
  }
  compass(c,cx,cy,radius,!!r);
  caption(c,head,cx,size*1.55,size,mute);
  caption(c,key,cx,h-size*1.64,size,ice);
}

// The true gap is often much smaller than one pixel. Keep the main
// trajectories at their actual positions and measure the gap separately.
export function gapTrace(c,s,w,h){
  if(h<108||w<186)return;
  const live=s.live.bodies[0],twin=s.twin.bodies[0];
  const history=[];
  for(let i=Math.max(s.readers,s.t-TRAIL+1);i<=s.t;i++){
    const j=i%TRAIL;
    history.push(Math.hypot(short(live.trailX[j]-twin.trailX[j],W),
      short(live.trailY[j]-twin.trailY[j],H)));
  }
  const largest=Math.max(...history);
  const ceiling=largest?10**Math.ceil(Math.log10(largest)):1;
  const bw=Math.min(320,w-20),bh=Math.min(96,h*.38);
  const x=w-bw-10,y=10,sz=fs(w,h);
  c.save();c.translate(x,y);
  c.beginPath();c.roundRect(0,0,bw,bh,12);c.fillStyle='#081622ec';c.fill();stroke(c,'#7495a544',1);
  caption(c,'Gap  '+magnitude(history.at(-1))+' sites',bw/2,sz*1.55,sz,ice);
  const left=sz*5.95,right=bw-13,lo=bh-13,hi=sz*3;
  if(lo-hi>4){
    segment(c,left,lo,right,lo,'#aacede68');segment(c,left,hi,right,hi,'#aacede45');
    caption(c,'0',left/2,lo,sz-1,mute);
    caption(c,magnitude(ceiling),left/2,hi,sz-1,mute);
    c.beginPath();
    history.forEach((d,i)=>c.lineTo(right-(history.length-1-i)/(TRAIL-1)*(right-left),lo-(lo-hi)*d/ceiling));
    stroke(c,mint,1.7);
    dot(c,right,lo-(lo-hi)*history.at(-1)/ceiling,2.5,mint);
  }
  c.restore();
}

// A single enlarged hand remains readable when a quiet preparation makes
// the entire phase surface the same colour. This is the actual local angle.
export function waterClock(c,f,q,w,h,rotated) {
  const r=Math.min(40,w*.081,h*.111),x=r+16,y=r+13;
  if(r<12)return;
  c.save();c.translate(x,y);
  c.rotate(rotated?Math.PI/2:0);
  dot(c,0,0,r+3,'#06131ff2');
  circle(c,0,0,r);stroke(c,'#8ddbe6af',1);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,u=r*Math.cos(a),v=r*Math.sin(a),m=i%6?.87:.72;
    segment(c,u*m,v*m,u*.96,v*.96,i%6?'#b2cdda8a':ice,i%6?1:1.7);
  }
  const p=f.phase[q],X=r*.7*Math.cos(p),Y=r*.7*Math.sin(p);
  segment(c,0,0,X,Y,mint,2.1);dot(c,0,0,2,ice);
  light(c,X,Y,r*.58,mint+'8d');dot(c,X,Y,r*.10,mint);
  c.restore();
  if(h>175)caption(c,q===centre(f)?'CENTRE':'PROBE',x,y+r+16,fs(w,h));
}
