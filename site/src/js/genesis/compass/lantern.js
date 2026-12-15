// Each pane belongs to one coordinate in the orthonormal basis. A similar
// pane scaled by |y| has exactly y² times the area. No minimum weight is
// drawn. The empty glass and its number stay selectable even at y = 0.
import {AQUA,GOLD,ICE,MUTED,PINK,SKY,TAU,alpha,begin,dot,glow,label,line,ring} from '../matter/art.js';

const turn=TAU/9, night='#040b14';
const atoms=[GOLD,ICE,AQUA],pairs=[[0,1],[0,2],[1,2]];
const warm=['#ffdc83','#fffce9','#ffbb42','#cf362e','#ff9658'];
const cold=['#a8edff','#efffff','#5fc7ff','#5745e6','#bc8bf8'];
const empty=['#8adcd8','#3e968c','#12506a','#0b1833','#295e84'];
const {min,max,abs,cos,sin,hypot,PI}=Math;
const clamp=(v,a,b)=>min(b,max(a,v));

function layout({width:w,height:h,reduce},time) {
  const wide=w>=1.26*h, tall=h>1.38*w, inside=!wide&&!tall;
  const size=clamp(min(w/42,h/26),9.5,14);
  const x=wide?w*.26:w/2,y=tall?h*.278:h/2;
  const r=max(3,min((wide ? .225 : .46)*w,y-size*2.25));
  const angle=-PI/2+(reduce?0:TAU*time/72);
  const plane={x:wide ? .74*w : w/2,y:tall ? .775*h : h/2,
    rx:wide ? .218*w : tall ? .44*w : .401*r,ry:wide ? r : tall ? .225*h-2.35*size : .401*r};
  return {w,h,x,y,r,size,plane,wide,tall,inside,angle,root:inside ? .477 : .137,
    bend:inside?[.194,.33]:[.137,.263]};
}

function stroke(g,colour,width=1){
  g.lineWidth=width;g.strokeStyle=colour;g.stroke();
}
function glass(g,length,a,b,palette,lit,focus,sheen) {
  const [rim,light,fire,deep,reflection]=palette;
  const gradient=g.createLinearGradient(0,0,length,0);
  for(const [t,colour] of [[0,light],[.19,fire],[.61,deep],[.93,reflection],[1,light]])
    gradient.addColorStop(t,colour);
  // Both side curves have x = length × t, so the lancet has a simple
  // closed-form cross-section for cutting the facets and testing taps.
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(length/3,-a,2*length/3,-b,length,0);
  g.bezierCurveTo(2*length/3,b,length/3,a,0,0);
  g.closePath();
  g.fillStyle=gradient;g.fill();
  if(length<1)return;
  g.save();g.clip();
  stroke(g,alpha(rim,lit||focus ? .99 : .85),lit?1.75:1.5);
  if(length<5){g.restore();return;}
  function facet(p,q,r,colour,transparency){
    g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineTo(...r);g.closePath();
    g.fillStyle=alpha(colour,transparency);g.fill();
    if(length>23)stroke(g,alpha(lit?light:rim,lit ? .4 : .23),.6);
  }
  for(const sign of [-1,1]){
    const edge=(t,ratio=1)=>[length*t,sign*3*t*(1-t)*(a*(1-t)+b*t)*ratio];
    const foot=[0,0], shoulder=edge(.29), knee=edge(.61), hip=edge(.815), tip=[length,0];
    const heart=[length*.41,0], eye=[length*.735,0], fold=edge(.51,.56);
    facet(foot,shoulder,fold,sign<0?light:night,.32);
    facet(foot,fold,heart,sign<0?fire:light,.43);
    facet(shoulder,knee,fold,sign<0?rim:deep,.33);
    facet(heart,fold,eye,sign<0?light:night,.29);
    facet(eye,fold,knee,sign<0?deep:reflection,.46);
    facet(eye,knee,hip,sign<0?reflection:light,.35);
    facet(eye,hip,tip,sign<0?light:deep,.49);
    if(length>34){
      g.beginPath();g.moveTo(...foot);
      g.bezierCurveTo(length/3,.92*sign*a,2*length/3,.92*sign*b,...tip);
      stroke(g,alpha(lit?light:rim,lit ? .72 : .36),.8);
    }
  }
  // A specular band on the cut glass. The sheen depends only on the
  // orientation of the pane under a fixed light, never on wall time.
  const shine=g.createLinearGradient(0,-a,length,b);
  for(const [t,strength] of [[0,0],[.32,.05],[.45,.32],[.52,.06],[.55,.15],[.71,0],[1,.14]]){
    shine.addColorStop(t,alpha(lit?'#fffbeb':ICE,strength*sheen));
  }
  g.fillStyle=shine;g.fillRect(0,-b,length,b*2);
  line(g,0,0,length,0,alpha(light,lit ? .89 : .48),.85);
  g.restore();
}

function compass(g,s,d,selected){
  const {x,y,r,angle,inside,root}=d;
  const start=r*root, length=(.827-root)*r;
  const [a,b]=d.bend.map(v=>v*r);
  const font=clamp(.069*r,8,16),scale=clamp(r/175,.7,2);
  glow(g,x,y,1.42*r,'#074b72',.37);
  glow(g,x,y,r*.83,'#064446',.46);
  // The outer dial measures elapsed femtoseconds, eight ticks per sector.
  ring(g,x,y,r,alpha('#86c4cc',.26),.78);
  ring(g,x,y,r*.852,alpha('#86c4cc',.33),.68);
  for(let j=0;j<72;j++){
    const theta=TAU*j/72-PI/2,c=cos(theta),v=sin(theta),major=j%8===0;
    const at=f=>[x+f*r*c,y+f*r*v];
    line(g,...at(major ? .955 : .977),...at(1),alpha(major?GOLD:ICE,major ? .65 : .28),major?1.15:.72);
  }
  g.beginPath();g.arc(x,y,r,-PI/2,-PI/2+TAU*s.time/72);
  stroke(g,alpha(GOLD,.66),1.15);
  const values=s.orbit.y;
  for(let i=0;i<9;i++){
    const t=angle+turn*i,c=cos(t),v=sin(t),q=abs(values[i]);
    const palette=values[i]<0?cold:warm,ink=palette[0],focus=selected===i;
    const at=f=>[x+r*f*c,y+r*f*v];
    const sheen=.16+.84*cos(t+.48)**2;
    g.save();g.translate(...at(root));g.rotate(t);
    glow(g,length*.49,0,length*.73,empty[0],focus ? .32 : .19,.74*b);
    // The lead edging follows the same two cubic curves as the glass.
    if(r>100)for(const side of [-1,1]){
      g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(length/3,side*1.12*a,2*length/3,side*1.12*b,length,0);
      stroke(g,alpha(GOLD,.1+.19*sheen),.74);
    }
    glass(g,length,a,b,empty,false,focus,sheen);
    if(q>0){
      glow(g,length*q*.67,0,q*.76*length,ink,.65,b*q*.98);
      glass(g,length*q,a*q,b*q,palette,true,focus,sheen);
      glow(g,length*q,0,scale*26*q,ink,.8);
      dot(g,length*q,0,2.4*scale*q,ICE);
    }
    if(focus){
      g.beginPath();
      for(const side of [-1,1]){
        g.moveTo(0,0);
        g.bezierCurveTo(length/3,side*1.09*a,2*length/3,side*1.09*b,length,0);
      }
      stroke(g,alpha(ink,.95),1.25);
    }
    g.restore();
    const [u,z]=at(.905);
    if(focus){
      glow(g,u,z,font*2.5,ink,.4);
      ring(g,u,z,.84*font,ink,.95);
    }
    label(g,String(i+1),u,z,focus?ink:ICE,'center',font);
    if(i===0){
      const [tx,ty]=at(1);
      glow(g,tx,ty,scale*9,GOLD,.85);
      dot(g,tx,ty,1.8*scale,ICE);
    }
  }
  ring(g,x,y,start,alpha(ICE,.43),.85);
  if(!inside){
    // The centre is the spindle of the dial, outside the data panes.
    ring(g,x,y,start*.84,alpha(GOLD,.62),1);
    ring(g,x,y,start*.67,alpha(SKY,.34),.85);
    glow(g,x,y,start*.93,GOLD,.53);
    dot(g,x,y,start*.15,'#fffce4');
  }
}

// Preserve the molecular plane, including its orientation and aspect ratio.
// Keep the launch and all previous positions in frame as the bodies scatter.
function projection(s,d){
  const {plane:{x,y,rx,ry},inside}=d;
  let reach=4.8,rise=inside?4.8:3.1;
  function include(q){
    for(let j=0;j<6;j+=2){
      const u=abs(q[j]),v=abs(q[j+1]);
      reach=max(reach,(inside?hypot(u,v):u)+.76);
      rise=max(rise,(inside?hypot(u,v):v)+.84);
    }
  }
  include(s.x);
  for(const row of s.history)include(row.x);
  const k=max(.1,min(rx/reach,ry/rise));
  return {k,project:(q,i)=>[x+k*q[2*i],y-k*q[2*i+1]]};
}

function trails(g,s,project,k){
  g.save();g.lineJoin='round';g.lineCap='round';
  for(let i=0;i<3;i++){
    const ink=atoms[i],rows=s.history;
    for(let n=0;n<rows.length;n+=10){
      const row=rows[n],strength=.16+.84*Math.exp((row.time-s.time)/10);
      const point=project(row.x,i);
      g.beginPath();g.moveTo(...point);
      for(let m=n+1;m<=min(n+10,rows.length-1);m++)g.lineTo(...project(rows[m].x,i));
      if(n+10>=rows.length)g.lineTo(...project(s.x,i));
      stroke(g,alpha(ink,.085*strength),clamp(k*.27,3,12));
      stroke(g,alpha(ink,.23*strength),clamp(k*.12,2.6,6));
      stroke(g,alpha(ink,.98*strength),clamp(k*.038,1,2.3));
      if(k>16&&n<rows.length-2)dot(g,...point,1.5,alpha(ink,strength));
    }
  }
  g.restore();
}

function nucleus(g,x,y,r,ink){
  glow(g,x,y,6*r,ink,.21);
  glow(g,x,y,2.6*r,ink,.48);
  const orb=g.createRadialGradient(x-.31*r,y-.36*r,.03*r,x,y,r);
  for(const [t,v] of [[0,'#ffffff'],[.21,ICE],[.42,ink],[.84,alpha(night,.9)],[1,ink]])orb.addColorStop(t,v);
  dot(g,x,y,r,orb);
  ring(g,x,y,r,alpha(ink,.85),.96);
  g.beginPath();g.arc(x,y,r*.89,-PI,-.45);
  stroke(g,alpha(ICE,.87),.85);
  if(r>7){
    ring(g,x,y,r*1.23,alpha(ink,.39),.83);
    glow(g,x-.4*r,y-.51*r,.52*r,'#ffffff',.86);
  }
}

function names(g,p,d,points,r,bar){
  const {inside,size,plane:{rx,ry,x:cx,y:cy}}=d;
  const placed=[],short=inside||rx<103;
  for(let i=0;i<3;i++){
    const [x,y]=points[i],ink=atoms[i];
    const text='ABC'[i]+(short?'':' · '+(i===2?p.isotope:'H'));
    const font=clamp(.2*rx,8,size),half=font*text.length*.31;
    let best=null;
    for(let j=0;j<12;j++){
      const u=cos(j*TAU/12),v=sin(j*TAU/12);
      const reach=r*1.6+.94*font+abs(u)*half;
      const tx=x+u*reach,ty=y+v*reach;
      if(inside?hypot(tx-cx,ty-cy)+half>rx*1.09:
        abs(tx-cx)+half>rx*1.01||abs(ty-cy)+font*.56>ry)continue;
      if(bar&&abs(ty-bar.y)<font*1.4&&tx-half<bar.end+3&&tx+half>bar.x-3)continue;
      if(placed.some(([a,b])=>abs(a-tx)<2*half+4&&abs(b-ty)<font*1.48))continue;
      const gap=min(...points.map(([a,b],id)=>id===i?Infinity:hypot(max(0,abs(a-tx)-half),b-ty)));
      const cost=abs(v-(i===1?1:-1))+.58*abs(u)+max(0,r*2.6+font-gap);
      if(!best||cost<best.cost)best={tx,ty,cost};
    }
    if(!best)continue;
    const {tx,ty}=best;
    label(g,text,tx,ty,ink,'center',font);
    placed.push([tx,ty]);
  }
}

function scattering(g,s,p,d){
  const {plane:{x,y,rx,ry},inside,size}=d;
  const {k,project}=projection(s,d),points=atoms.map((_,i)=>project(s.x,i));
  const distances=pairs.map(([i,j])=>hypot(s.x[i*2]-s.x[j*2],s.x[i*2+1]-s.x[j*2+1]));
  const nearest=distances.indexOf(min(...distances));
  const r=max(1.65,min(22,k*.39,k*distances[nearest]*.284));
  const which=s.partner??nearest,[i,j]=pairs[which];
  const sep=distances[which],id='ABC'[i]+'ABC'[j];
  // A geometric ruler behind the nuclei. Adjacent concentric circles
  // are one Bohr radius apart, independent of electronic coordinates.
  glow(g,x,y,rx*1.22,'#0d4178',.55,ry*1.23);
  const span=min(rx,ry);
  for(let j=1;j*k<span;j++){
    ring(g,x,y,j*k,alpha(SKY,.19*(1-j*k/span)+.042),.75);
  }
  for(let j=0;j<2;j++){
    const len=j?ry:rx,dx=1-j,dy=j;
    const axis=g.createLinearGradient(x-len*dx,y-len*dy,x+len*dx,y+len*dy);
    axis.addColorStop(0,alpha(SKY,0));axis.addColorStop(.5,alpha(SKY,.34));axis.addColorStop(1,alpha(SKY,0));
    line(g,x-len*dx,y-len*dy,x+len*dx,y+len*dy,axis,.8);
    for(let n=1;n*k<len;n++)for(const side of [-1,1]){
      const a=x+side*dx*n*k,b=y+side*dy*n*k;
      line(g,a-dy*2.7,b-dx*2.7,a+dy*2.7,b+dx*2.7,alpha(ICE,.41),.86);
    }
  }
  trails(g,s,project,k);
  // This caliper follows the nearest pair until the exit detector can
  // assign a channel. It never predicts a bond from distance alone.
  if(!s.exit||s.partner!=null){
    const [a,b]=points[i],[u,v]=points[j];
    const grad=g.createLinearGradient(a,b,u,v);
    grad.addColorStop(0,atoms[i]);grad.addColorStop(1,atoms[j]);
    g.save();
    if(s.partner==null)g.setLineDash([clamp(k*.09,2,5),2.6]);
    line(g,a,b,u,v,grad,clamp(k*.038,1,2));
    g.restore();
  }
  for(let n=0;n<3;n++)nucleus(g,...points[n],r,atoms[n]);
  let bar=null;
  if(!inside&&rx>94){
    const x0=x-rx*.88,end=x0+k+size*3.4;
    for(const y0 of [y+ry*.89,y-ry*.89]){
      if(points.some(([a,b])=>abs(y0-b)<r+size&&a+r>x0&&a-r<end))continue;
      bar={x:x0,y:y0,end};
      line(g,x0,y0,x0+k,y0,MUTED);
      for(const a of [x0,x0+k])line(g,a,y0-3,a,y0+3,MUTED);
      label(g,'1 a₀',x0+k+6,y0,MUTED,'left',size);
      break;
    }
  }
  names(g,p,d,points,r,bar);
  if(s.exit&&s.partner==null)return [s.exit==='budget'?'Budget · no channel':'Stopped · no channel',PINK];
  const name=s.partner==null?'Nearest':s.partner===0?'Return':'Exchange';
  return [name+' '+id+' · '+sep.toFixed(2)+' a₀',s.partner==null?MUTED:AQUA];
}

function value(x,digits){
  return x!==0&&abs(x)<.01?x.toExponential(1):x.toFixed(digits);
}
function readings(g,s,d,index,status){
  const {x,w,h,y,wide,tall,size,plane}=d;
  const margin=max(9,size*1.34),dx=wide?w*.445:w*.93;
  const print=(word,u,v,colour=MUTED,maxWidth=dx)=>
    label(g,word,u,v,colour,'center',min(size,maxWidth/(word.length*.62)));
  const time=s.time.toFixed(2)+' fs';
  const v=s.orbit.y[index],ink=v<0?cold[0]:warm[0];
  const number=(v>0?'+':v<0?'−':'')+value(abs(v),dx<180?3:5);
  const readout=(dx<180?'':'Petal ')+(index+1)+'   '+number+'   '+value(v*v*100,2)+'%';
  const area=dx>230?'Weight by area  ·  tap a petal':'Basis weights';
  if(wide||tall){
    print(area,x,margin);
    print(readout,x,tall?2*y-margin:h-margin,ink);
    print((dx>205?'Nuclei  ·  ':'')+time,plane.x,tall?2*y+margin:margin,ICE);
    print(status[0],plane.x,h-margin,status[1]);
  }else{
    print(status[0],.321*w,margin,status[1],.58*w);
    print(time,.81*w,margin,ICE,.31*w);
    print(readout,x,h-margin,ink);
  }
}

export function lantern(canvas){
  const g=canvas.getContext('2d');
  let frame;
  return {
    draw(s,p,info){
      begin(g,info);
      const d=layout(info,s.time),values=s.orbit.y;
      const strongest=values.reduce((i,v,j)=>abs(v)>abs(values[i])?j:i,0);
      const index=s.probe??strongest;
      compass(g,s,d,index);
      const status=scattering(g,s,p,d);
      readings(g,s,d,index,status);
      frame=d;
    },
    pick(x,y,info){
      if(!frame||x<0||y<0||x>1||y>1)return null;
      const {w,h,r,root,angle,bend:[a,b]}=frame;
      const u=(x*w-frame.x)/r,v=(y*h-frame.y)/r;
      const sector=Math.round((Math.atan2(v,u)-angle)/turn),i=(sector%9+9)%9;
      const theta=angle+sector*turn;
      const along=u*cos(theta)+v*sin(theta),across=abs(v*cos(theta)-u*sin(theta));
      const t=(along-root)/(.827-root),pad=min(.077,6/r);
      const half=3*t*(1-t)*(a*(1-t)+b*t);
      const numbered=hypot(along-.905,across)<max(.069,min(11/r,.15));
      if(numbered||(t>=0&&t<=1&&across<=half+pad))return {x:(i+.5)/9,y:.5};
      return null;
    }
  };
}
