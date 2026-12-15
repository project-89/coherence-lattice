import {AQUA,GOLD,ICE,MUTED,PINK,SKY,TAU,alpha,begin,dot,glow,label,line,mark,ring} from '../matter/art.js';
import {lamp} from './light.js';
import {END,PREP,limits} from './clock.js';

const dark='#02101a';
function layout({width:w,height:h}){
  const wide=w>1.18*h&&w>254;
  const room=wide?Math.min(.36*h,.18*w):Math.min(.3*w,.164*h);
  const centres=wide?[[.236*w,.5*h],[.705*w,.5*h]]:[[w/2,.27*h],[w/2,.724*h]];
  return {wide,cy:centres[0][1],cx:centres[0][0],x:centres[1][0],y:centres[1][1],room};
}
function text(g,str,x,y,colour,size=14){
  g.save();
  g.fillStyle=colour;g.textAlign='center';g.textBaseline='middle';
  g.font='italic 430 '+size+'px "Newsreader Variable",Georgia,serif';
  g.fillText(str,x,y);
  g.restore();
}
function hand(g,s,p,d){
  const {cx:x,cy:y,room:r}=d;
  const {o,w}=s;
  const phase=Math.atan2(-w.v,w.u),target=Math.atan2(-o.y,o.x);
  const short=Math.atan2(Math.sin(target-phase),Math.cos(target-phase));
  const on=(a,f=1)=>[x+f*r*Math.cos(a),y+f*r*Math.sin(a)];
  const lit=r>87;
  // A meridian is the halfway mixture. The two poles are pure g² and u².
  glow(g,x,y,1.35*r,'#164572',.31);
  for(let j=0;j<96;j++){
    const a=TAU*j/96;
    const major=j%8===0;
    line(g,...on(a,major?.91:.965),...on(a),alpha(major?ICE:AQUA,major?.66:.31),major?1.2:.75);
  }
  ring(g,x,y,r*1.028,alpha(AQUA,.24));
  ring(g,x,y,r*.75,alpha(SKY,.17));
  ring(g,x,y,r*.48,alpha(SKY,.11));
  if(lit)for(const [sign,name] of [[1,'g²'],[-1,'u²']]){
    text(g,name,x+sign*1.15*r,y+2,alpha(ICE,.8),Math.min(20,.149*r+2));
  }
  // Projection behind the dial indicates the g² fraction, from 0 to 1.
  line(g,x-.81*r,y,x+.81*r,y,alpha(ICE,.22));
  line(g,x-.81*r,y,x+w.u*.81*r,y,alpha(GOLD,.42),2);
  line(g,...on(phase,.81),x+w.u*.81*r,y,alpha(GOLD,.34),.95);
  dot(g,x+w.u*.81*r,y,2,GOLD);
  if(Math.abs(short)>.002){
    g.save();
    g.lineWidth=Math.max(2,r*.055);
    g.strokeStyle=alpha(GOLD,.15);
    g.beginPath();g.arc(x,y,.86*r,phase,phase+short,short<0);g.stroke();
    g.restore();
  }
  line(g,x,y,...on(target,1.054),alpha(AQUA,.47),1);
  const [tx,ty]=on(target,1.036);
  glow(g,tx,ty,Math.min(r*.26,35),AQUA,.65);
  ring(g,tx,ty,Math.min(7,r*.06),AQUA,1.45);
  dot(g,tx,ty,2,ICE);
  const [px,py]=on(phase,.935);
  line(g,...on(phase,-.19),px,py,alpha(GOLD,.24),6);
  line(g,...on(phase,-.19),px,py,GOLD,1.8);
  glow(g,px,py,Math.min(r*.23,39),GOLD,.83);
  dot(g,px,py,Math.min(6,.044*r+1),'#fff3d4');
  dot(g,x,y,4.5,dark);ring(g,x,y,4.5,GOLD,1.2);
}
function arrow(g,x,y,delta,ink){
  if(Math.abs(delta)<3)return;
  const end=x+delta;
  line(g,x,y,end,y,dark,3);
  line(g,x,y,end,y,ink,1.5);
  const barb=Math.sign(delta)*Math.min(5,Math.abs(delta)*.38);
  for(const side of [-1,1])line(g,end,y,end-barb,y+side*Math.abs(barb)*.7,ink,1.5);
}
function nuclei(g,s,d){
  const {x,y,scale,room}=d;
  const half=.5*scale*s.o.r, radius=Math.max(2,Math.min(5,room*.026));
  for(const side of [-1,1]){
    const xx=x+half*side;
    glow(g,xx,y,5*radius,GOLD,.75);
    ring(g,xx,y,radius+1,alpha(dark,.6),1.8);
    dot(g,xx,y,radius,'#fffbe7');
    // Saturate the arrow length for close approach. The measured force is
    // always available without saturation, with positive outward.
    const sign=Math.sign(s.w.force)*side;
    const l=scale*.77*Math.tanh(Math.abs(s.w.force)/.062);
    arrow(g,xx+(radius+3)*sign,y,sign*Math.min(l,sign===side?room*.36:.64*half),ICE);
  }
}
function face(g,s,p,info,device){
  const {width:w,height:h}=info;
  const d=layout(info),{room:r,x,y,cx,cy,wide}=d;
  // Keep a fixed ruler over the normal vibration. Widen it smoothly for
  // large separations. It applies only to the cloud on the right.
  d.reach=Math.max(3.6,s.o.r*.5+1.7);
  d.scale=Math.min(r*1.43,wide?w*.272:w*.5)/d.reach;
  device.draw(g,s,info,d);
  const big=r>=113, tiny=r<61;
  if(wide){
    const a=cx+r*1.29,b=x-d.scale*d.reach*.85;
    if(b>a)for(let j=0;j<32;j++){
      const t=(j+.5)/32;
      dot(g,a+(b-a)*t,y,1.15,alpha(AQUA,Math.sin(t*Math.PI)*.65));
    }
  }
  hand(g,s,p,d);
  nuclei(g,s,d);
  const above=r+(wide?20:Math.min(20,.04*h)),size=big?18:14;
  if(!tiny&&cy-above>13){
    text(g,'The electronic hand',cx,cy-above,ICE,size);
    if(wide||h>520)text(g,'Two nuclei',x,y-above,ICE,size);
  }
  const yt=cy+above, bottom=y+above;
  const font=r>123?12:10;
  if(!tiny&&cy-above>13){
    label(g,'hand',cx-11,yt,GOLD,'right',font);
    label(g,'·',cx,yt,MUTED,'center',font);
    label(g,'target',cx+11,yt,AQUA,'left',font);
  }
  const message=s.stop?'Held · '+s.stop:s.step<=PREP?'Held while settling':s.time.toFixed(2)+' fs';
  label(g,message+(tiny?'':'   /   '+s.o.r.toFixed(3)+' a₀'),x,Math.min(h-14,bottom),
    s.stop?PINK:ICE,'center',font);
}

const small=x=>x===0?'0':x.toExponential(1).replace('e-','e−');
const pad=w=>Math.max(21,Math.min(48,w*.073));
function audit(g,s,p,{width:w,height:h}){
  const L=pad(w),R=w-L,ww=R-L,compact=h<260,tiny=w<340||compact;
  const list=s.history;
  const focus=list[s.probe]||list.at(-1);
  const X=row=>L+ww*row.step/END;
  const height=compact?.23*h:Math.max(36,.245*h);
  const upper=h*.19,lower=h*.636;
  const max=Math.max(3.3,...list.map(q=>Math.max(q.r,q.exact||0)))*1.01;
  const yD=r=>upper+height*(1-(r-.62)/(max-.62));
  const yF=n=>lower+height*Math.max(0,Math.min(1,(1-Math.log10(Math.max(n,1e-10)))/11));
  const threshold=limits[p.grade];
  const sz=tiny?10:12;
  for(const top of [upper,lower]){
    for(let j=0;j<=4;j++)line(g,L,top+j*height/4,R,top+j*height/4,'#183043');
    line(g,L,top,L,top+height,'#355063');
    line(g,X(focus),top,X(focus),top+height,alpha(ICE,.32));
  }
  function trace(key,yf,colour,thick=false,dash=false){
    const Y=row=>yf(typeof key==='string'?row[key]:key(row));
    g.save();
    if(dash)g.setLineDash([3,3]);
    g.lineWidth=thick?2.6:1.4;g.strokeStyle=colour;
    let raised=true;
    g.beginPath();
    for(const row of list){
      if(key==='exact'&&row.exact==null){raised=true;continue;}
      g[raised?'moveTo':'lineTo'](X(row),Y(row));
      raised=false;
    }
    g.stroke();
    g.restore();
    if(key!=='exact'||focus.exact!=null)dot(g,X(focus),Y(focus),thick?3.1:2.35,colour);
  }
  trace('r',yD,GOLD,true);
  trace('exact',yD,ICE,false,true);
  trace('bound',yF,SKY,false);
  trace(row=>Math.abs(row.ref-row.force),yF,GOLD,true);
  line(g,L,yF(threshold),R,yF(threshold),PINK,1.2);
  const banner=upper-Math.min(16,upper*.25);
  label(g,tiny?'R  /  a₀':'Nuclear distance  /  a₀',L,banner,ICE,'left',sz);
  label(g,focus.r.toFixed(4),R,banner,GOLD,'right',sz);
  label(g,tiny?'ΔF':'Force error  /  Eh per a₀',L,lower-13,ICE,'left',sz);
  label(g,small(Math.abs(focus.ref-focus.force)),R,lower-13,GOLD,'right',sz);
  if(!compact){
    label(g,tiny?'White · reference':'White dashes · reference trajectory',L,upper+height+15,MUTED,'left',sz-1);
    label(g,'Bound',L,lower+height+16,SKY,'left',sz);
    label(g,'Limit '+small(threshold),R,lower+height+16,PINK,'right',sz);
  }
  if(h>355&&w>340)label(g,'tick '+focus.step+'    /    '+focus.time.toFixed(2)+' fs',w*.5,h-20,MUTED,'center',sz);
}
export function renderer(canvas,terms) {
  const g=canvas.getContext('2d',{alpha:false});
  let device;
  return {
    draw(s,p,info){
      begin(g,info);
      if(info.view==='audit')return audit(g,s,p,info);
      device??=lamp(terms);
      face(g,s,p,info,device);
    },
    pick(x,y,info){
      if(info.view==='audit')return {x:Math.min(1,Math.max(0,(x*info.width-pad(info.width))/(info.width-2*pad(info.width)))),y:.5};
      const {cx,cy,room}=layout(info);
      const a=x*info.width-cx,b=cy-y*info.height;
      const radius=Math.hypot(a,b);
      if(radius>room*1.32||radius<room*.08)return null;
      return {x:Math.atan2(b,a)/TAU+.5,y:.5};
    },
    destroy(){device?.destroy();}
  };
}
