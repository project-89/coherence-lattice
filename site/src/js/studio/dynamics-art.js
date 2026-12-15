// The same slider drives the picture and the graph. All lengths, angles
// and scores below are functions of one instantaneous state.
import {ice,gold,blue,chalk,grid} from '../physics/observatory.js';
const {PI,sin,cos,abs,min,max}=Math;
const d=PI/180,mist='#aec7d6',rose='#ffb6a1',faint='#355269',sea='#0a1e2a';
const signed=(n,k=0)=>(n<0?'−':n>0?'+':'')+abs(n).toFixed(k);
const turn=(a,b,r,t)=>[a+r*cos(t),b-r*sin(t)];
const scenes={
  oscillators:['The dotted arc follows the raw subtraction from blue to gold, while the bright arc marks the shortest gap.',gap],
  capital:['The dotted line drops the gold tip onto the blue axis to reveal its signed shadow.',shadow],
  clr:['The two pairs have the same gap, but each ribbon’s width and the arrow above it follow that pair’s pull.',bond],
  ascent:['The mean arrow ends halfway between the two tips, and its missing length sets the height of the rectangle.',area]
};
const books=Object.fromEntries(Object.entries(scenes).map(([id,first])=>[id,[first]]));
function add(id,description,draw){books[id].push([description,draw]);}
export function caption(id,i){
  return Object.hasOwn(books,id)&&Number.isInteger(i)?books[id][i]?.[0]||'':'';
}
export function illustrate(v,id,i,x,y){
  if(!caption(id,i)||!v.w||!v.h)return;
  v.ctx.save();
  try {books[id][i][1](v,x,y);} finally {v.ctx.restore();}
}
function dash(v,draw){
  v.ctx.save();v.ctx.setLineDash([3,5]);draw();v.ctx.restore();
}
function sector(v,a,b,r,start,end,col){
  if(start===end)return;
  const c=v.ctx;
  const fill=c.createRadialGradient(a,b,0,a,b,r);
  fill.addColorStop(0,col+'06');fill.addColorStop(1,col+'42');
  c.beginPath();c.moveTo(a,b);c.arc(a,b,r,-start,-end,end>start);
  c.closePath();c.fillStyle=fill;c.fill();
  v.path(t=>turn(a,b,r,start+(end-start)*t),col,2.6);
}
function dial(v,a,b,r){
  v.glow(a,b,r*1.22,'#197587',.19);
  v.dial(a,b,r);
  v.circle(a,b,r*.79,'#b8eef71c');
  v.circle(a,b,r*.46,'#b8eef71c');
}
function gap(v,x,y){
  const {w,h}=v,wide=w>400;
  const a=w*(wide?.30:.31),b=h*.53,r=min(w*.232,h*.348);
  const origin=PI/2,A=origin-350*d,B=origin-x*d;
  const short=((y+540)%360)-180;
  dial(v,a,b,r);
  v.text('0°',a,b-r-22,mist,12);
  // Clock angles increase clockwise from twelve. The rim and interior
  // deliberately show two representatives of the same phase difference.
  dash(v,()=>v.path(t=>turn(a,b,r*1.11,A+(B-A)*t),blue,2));
  sector(v,a,b,r*.62,A,A-short*d,gold);
  v.hand(a,b,r*.78,A,ice);v.hand(a,b,r*.94,B,gold);
  const c=w*.79,fs=wide?14:12,n=wide?25:19;
  v.text('A  350°',c,h*.17,ice,fs);
  v.text('B  '+x+'°',c,h*.29,gold,fs);
  v.line(c-min(58,w*.13),h*.38,c+min(58,w*.13),h*.38,faint);
  v.text('Raw turn',c,h*.474,mist,fs);
  v.text(signed(y)+'°',c,h*.59,blue,n);
  v.text('Short gap',c,h*.748,mist,fs);
  v.text(abs(short)+'°',c,h*.866,gold,n);
}

function shadow(v,x,y){
  const {w,h,ctx:c}=v;
  const a=w/2,b=h*.69,r=min(.405*w,h*.59);
  const [X,Y]=turn(a,b,r,x*d),foot=a+y*r;
  v.glow(a,b,r*1.22,'#147387',.25);
  v.path(t=>turn(a,b,r,PI*t),grid,1.4);
  for(let j=0;j<=36;j++){
    const t=j*5*d;
    v.line(...turn(a,b,r,t),...turn(a,b,r*(j%3?.97:.93),t),j%3?grid:mist);
  }
  v.line(a-r-10,b,a+r+10,b,grid);
  v.arrow(a,b,a+r,b,ice,2.4);
  c.beginPath();c.moveTo(a,b);c.lineTo(X,Y);c.lineTo(foot,b);c.closePath();
  c.fillStyle=y<0?'#ffb6a11f':'#ffdb9b1a';c.fill();
  if(abs(a-X)>17&&b-Y>15){
    const s=Math.sign(y)*8;
    v.line(foot-s,b,foot-s,b-8,mist);
    v.line(foot-s,b-8,foot,b-8,mist);
  }
  sector(v,a,b,r*.29,0,x*d,gold);
  dash(v,()=>v.line(X,Y,foot,b+12,mist,1.25));
  v.arrow(a,b,X,Y,gold,2.25);
  v.star(X,Y,3.7,gold);v.circle(a,b,2.7,chalk,true);
  const tint=y<0?rose:ice;
  v.line(a-r,b+12,a+r,b+12,faint);
  v.line(a,b+12,foot,b+12,tint,4);v.star(foot,b+12,3.3,tint);
  v.text('−1',a-r,b+34,mist,13);v.text('+1',a+r,b+34,mist,13);
  v.text('Shadow  '+signed(y,2),a,b+36,tint,15);
}

function bond(v,x){
  const {w,h,ctx:c}=v;
  const span=min(580,w),left=(w-span)/2;
  const a=left+.16*span,b=left+.59*span,legend=left+.845*span;
  const r=min(h*.162,span*.107),small=span<360;
  v.line(left+.051*span,h/2,left+span*.949,h/2,faint);
  for(const [f,K,col,title] of [[.278,x,ice,'Adaptive'],[.765,.5,gold,'Control']]){
    const m=f*h,L=a+r,R=b-r,thickness=K*r*.32;
    const g=c.createLinearGradient(L,0,R,0);
    g.addColorStop(0,col+'6c');g.addColorStop(.5,col);g.addColorStop(1,col+'6c');
    if(K>0){
      v.glow((a+b)/2,m,(b-a)*.5,col,.07*K);
      v.line(L,m,R,m,g,thickness);
      v.line(L,m,R,m,chalk,.33*thickness);
    }else dash(v,()=>v.line(L,m,R,m,grid));
    for(const centre of [a,b]){
      v.circle(centre,m,r,sea,true);v.dial(centre,m,r);
    }
    v.hand(a,m,r*.77,PI/2,col);v.hand(b,m,r*.77,0,col);
    if(K>0)v.arrow(a,m-r*.77,a+K*.32*(b-a),m-r*.77,col,2);
    v.text(title,legend,m-11,col,small?12:14);
    v.text('K  '+K.toFixed(2),legend,m+12,chalk,small?14:18);
  }
}

function area(v,x,y){
  const {w,h,ctx:c}=v,small=w<420;
  const a=.237*w,b=.47*h,r=min(.191*w,.318*h),t=x*d/2;
  const agreement=cos(2*t),diversity=1-cos(t);
  const [X,Y]=turn(a,b,r,t),[U,V]=turn(a,b,r,-t);
  dial(v,a,b,r);
  sector(v,a,b,r*.79,-t,t,gold);
  dash(v,()=>v.line(X,Y,U,V,mist,1.25));
  v.hand(a,b,r,t,ice);v.hand(a,b,r,-t,gold);
  v.arrow(a,b,X,b,blue,2.4);
  v.star(X,b,3.1,blue);
  v.line(X,b,a+r,b,rose,3);
  v.text('Mean  '+cos(t).toFixed(2),a,h*.886,blue,small?13:15);
  // Stretch the vertical axis and label its maximum. The highest possible
  // diversity in the selected interval is 1 − cos(π/4), just under 0.30.
  const left=.565*w,top=.245*h,W=.373*w,H=h*.486;
  const bottom=top+H,u=agreement*W,vh=diversity/.30*H;
  const cx=left+W*.5,fs=small?12:14;
  v.text('Diversity  '+diversity.toFixed(2),cx,h*.12,rose,fs);
  v.text('Agreement  '+agreement.toFixed(2),cx,h*.886,ice,fs);
  for(let i=0;i<=4;i++)v.line(left+W*i/4,top,left+W*i/4,bottom,faint);
  for(let j=0;j<=3;j++)v.line(left,top+H*j/3,left+W,top+H*j/3,faint);
  v.text('0.3',left-6,top,mist,11,'right');
  v.text('0',left-6,bottom,mist,11,'right');
  v.text('1',left+W,bottom+12,mist,11);
  const g=c.createLinearGradient(left,bottom,left+u,bottom-vh);
  g.addColorStop(0,ice+'50');g.addColorStop(1,gold+'c0');
  c.fillStyle=g;c.fillRect(left,bottom-vh,u,vh);
  if(y>0){
    v.line(left,bottom-vh,left+u,bottom-vh,gold);
    v.line(left+u,bottom-vh,left+u,bottom,gold);
  }
  v.line(left,bottom,left+u,bottom,ice,3);
  v.line(left,bottom,left,bottom-vh,rose,3);
  v.star(left+u,bottom-vh,3.3,gold);
}

// Shared visual grammar for signed contributions, curves and small clocks.
const num=(x,k=2)=>Number(x.toFixed(k)).toString().replace('-','−');
function note(v,str,f=.91,col=chalk){
  v.text(str,v.w/2,v.h*f,col,v.w<372?12:14);
}
function rows(v,list,limit,positive=false){
  const a=v.w*.09,b=v.w-a,zero=positive?a:v.w/2;
  const pitch=v.h/(list.length+.12);
  list.forEach(([label,value,col],i)=>{
    const y=pitch*(i+.75),end=zero+(b-zero)*value/limit,fs=v.w<388?12:14;
    v.text(label,a,y-21,mist,fs,'left');
    v.text(num(value,3),b,y-21,col,fs,'right');
    v.line(a,y,b,y,faint,4);
    v.line(zero,y-8,zero,y+8,mist);
    v.line(zero,y,end,y,col,4);
    v.star(end,y,3.7,col);
  });
}
function plot(v,lo,hi,minY,maxY){
  const X=x=>v.w*(.08+.84*(x-lo)/(hi-lo));
  const Y=y=>v.h*(.78-.56*(y-minY)/(maxY-minY));
  for(let j=0;j<=4;j++){
    const a=X(lo+(hi-lo)*j/4),b=Y(minY+(maxY-minY)*j/4);
    v.line(a,Y(minY),a,Y(maxY),faint);
    v.line(X(lo),b,X(hi),b,faint);
  }
  if(minY<0&&maxY>0)v.line(X(lo),Y(0),X(hi),Y(0),mist);
  return {X,Y,curve:(fn,col=ice)=>v.path(t=>{
    const x=lo+t*(hi-lo);return [X(x),Y(fn(x))];
  },col,2.4),pin:(x,y,col=gold)=>v.star(X(x),Y(y),4.7,col)};
}
function little(v,a,b,r,t,col){
  v.circle(a,b,r,sea,true);v.circle(a,b,r,grid);
  v.hand(a,b,r*.76,t,col);
}
function ring(v,angles,colourLinks=false){
  const n=angles.length,r=v.h*.31,clock=r*(n===12?.219:.295);
  const pts=angles.map((_,i)=>turn(v.w/2,v.h*.438,r,PI/2-2*PI*i/n));
  pts.forEach((p,i)=>{
    const j=(i+1)%n;
    const col=angles[i]===angles[j]?ice:rose;
    v.line(...p,...pts[j],colourLinks?col:grid,colourLinks?3:1.6);
  });
  pts.forEach((p,i)=>little(v,...p,clock,angles[i],n===12?(i?ice:gold):angles[i]===0?ice:gold));
}
function fourNodes(v,links,nodes){
  const pad=v.w*.1,gap=v.w*.8/3,r=min(gap*.245,v.h*.118);
  links.forEach(([label,col,weight],i)=>{
    const a=pad+gap*i;
    v.line(a,v.h/2,a+gap,v.h/2,grid);
    if(weight>0)v.line(a,v.h/2,a+gap,v.h/2,col,weight);
    v.text(label,a+gap/2,v.h*.285,col,13);
  });
  nodes.forEach((t,i)=>{
    const a=pad+gap*i;
    if(typeof t==='number')little(v,a,v.h/2,r,t,gold);
    else{v.glow(a,v.h/2,2*r,t,.3);v.circle(a,v.h/2,.76*r,t,true);}
  });
}

// Oscillators
add('oscillators','The blue and gold crests are a quarter turn apart on a one-second strip.',(v,x,y)=>{
  const X=t=>v.w*(.095+.81*t),Y=z=>v.h*(.55-.23*z);
  v.line(X(0),Y(0),X(1),Y(0),grid);
  v.path(t=>[X(t),Y(cos(2*PI*x*t))],gold,2.1,240);
  v.path(t=>[X(t),Y(sin(2*PI*x*t))],ice,2.1,240);
  for(const [t,col] of [[0,gold],[y,ice]]){
    dash(v,()=>v.line(X(t),v.h*.21,X(t),Y(0),col));v.star(X(t),Y(1),3.5,col);
  }
  v.line(X(0),v.h*.21,X(y),v.h*.21,chalk,2);
  note(v,'Crest delay   '+num(y,3)+' s',.106);
  v.text('0 s',X(0),v.h*.9,mist,12);v.text('1 s',X(1),v.h*.9,mist,12);
});
add('oscillators','The envelope shows the largest possible combined amplitude as the two tones drift in and out of phase.',(v,x,y)=>{
  const X=t=>v.w*(.08+.84*t),Y=z=>v.h*(.5-.248*z);
  const wave=t=>abs(cos(PI*y*t));
  for(let i=0;i<=160;i++){
    const t=i/160,z=wave(t);
    v.line(X(t),Y(z),X(t),Y(-z),'#8be8f128',v.w/190);
  }
  for(const sign of [1,-1])v.path(t=>[X(t),Y(sign*wave(t))],ice,1.9,240);
  v.line(X(0),Y(0),X(1),Y(0),grid);
  for(let j=1;j<=y;j++)v.star(X(j/y),Y(1),3.7,gold);
  note(v,y===0?'The crests stay together':y<1?'Less than one lap gained':'Gold marks each lap gained',.11,gold);
  note(v,'One second',.91,mist);
});
add('oscillators','The horizontal push moves the tip right and the gold ray gives its new direction.',(v,x,y)=>{
  const a=v.w*.48,b=v.h*.444,r=min(v.w*.344,v.h*.31),t=x*d;
  const p=turn(a,b,r,t),q=[p[0]+r*.2,p[1]];
  dial(v,a,b,r);v.hand(a,b,r,t,ice);sector(v,a,b,r*.5,t,t+y,gold);
  v.line(a,b,...q,gold,1.5);v.star(...q,3.6,gold);
  v.arrow(...p,...q,rose,2.7);
  note(v,'Turn   '+signed(y/d,1)+'°',.919,gold);
});
add('oscillators','Subtract the speed of A from the speed of B and the two corrections reinforce each other.',(v,x)=>{
  const k=-sin(x*d);
  rows(v,[['Free speed difference',1,mist],['Change in B',k,gold],['Subtract change in A',k,ice]],1);
});
add('oscillators','A steady gap is possible where the gold speed difference meets the blue correction curve.',(v,x)=>{
  const {X,Y,curve,pin}=plot(v,0,360,-2,3);
  curve(t=>2*sin(t*d));v.line(X(0),Y(x),X(360),Y(x),gold,2.5);
  if(x<=2){
    const a=Math.asin(x/2)/d;pin(a,x);if(x!==2)pin(180-a,x);
  }
  note(v,(x>2?'No crossings':x===2?'One touching point':'Two crossings')+' in one turn',.1);
  note(v,'Gap from 0° to 360°',.924,mist);
});
add('oscillators','The gold tangent shows whether the gap speed rises or falls as the gap increases.',(v,x,y)=>{
  const {X,Y,curve,pin}=plot(v,0,180,-1.5,1.5);
  const f=t=>1-2*sin(t*d),u=max(0,x-23),z=min(180,x+23);
  curve(f);pin(30,0,ice);pin(150,0,ice);
  const tangent=t=>f(x)+d*y*(t-x);
  v.line(X(u),Y(tangent(u)),X(z),Y(tangent(z)),gold,2.6);pin(x,f(x));
  note(v,'Gap speed   '+num(f(x))+' rad/s',.1);note(v,'Gap from 0° to 180°',.92,mist);
});
add('oscillators','Start at the gold hand and follow the clocks clockwise to see the same angle step at each link.',(v,x)=>{
  ring(v,Array.from({length:12},(_,i)=>i*x*PI/6));
  note(v,'Step between neighbours   '+signed(30*x)+'°');
});
add('oscillators','Each spoke shows one neighbour’s excess change in radians, with gold marking a change of at least 0.1.',(v,x)=>{
  const a=v.w/2,b=v.h/2,r=min(v.w*.28,v.h*.346);
  [.12,.18,.28,.4].forEach((k,i)=>{
    const t=PI/4+i*PI/2,p=turn(a,b,r,t),z=k*sin(x*d),col=z>=.1?gold:mist;
    v.line(a,b,...p,col,k*9);
    v.star(...p,3+13*z,col);
    v.text(z.toFixed(3),p[0],p[1]+(p[1]<b?-21:21),col,13);
  });
  little(v,a,b,r*.34,x*d,ice);
});

// Agreement and participation
add('capital','The first three hands stay put while the last link ranges from full agreement to full opposition.',(v,x,y)=>{
  fourNodes(v,[['1',ice,4],['1',ice,4],[num(x),x<0?rose:ice,4*abs(x)]],[0,0,0,Math.acos(x)]);
  note(v,'Average first   '+num(y,3),.81);
});
add('capital','Gold hands point west and blue hands point east, each opposite pair cancelling in the sum.',(v,x)=>{
  ring(v,Array.from({length:8},(_,i)=>i<x?PI:0));note(v,'Net eastward units   '+signed(8-2*x));
});
add('capital','Blue links join neighbours that agree and pink links cross the boundaries between groups.',(v,x)=>{
  const angles=[];
  for(let i=0;i<x;i++){
    const k=i===0?5-x:1;
    angles.push(...Array(k).fill(0),...Array(k).fill(PI));
  }
  ring(v,angles,true);note(v,(8-2*x)+' matching    ·    '+2*x+' opposing');
});
function rectangle(v,width,height,compare){
  const W=min(v.w*.79,v.h*1.41),H=v.h*.68,a=(v.w-W)/2,b=v.h*.79,c=v.ctx;
  const patch=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(a+W*x,b-H*y,W*w,-H*h);};
  for(let i=0;i<=5;i++){
    v.line(a+W*i/5,b,a+W*i/5,b-H,faint);
    v.line(a,b-H*i/5,a+W,b-H*i/5,faint);
  }
  patch(0,0,width,height,'#9df4ff42');
  if(compare){
    patch(0,height,.6,.8-height,'#ff927c70');
    patch(.6,0,width-.6,height,gold+'71');
    dash(v,()=>{v.line(a,b-.8*H,a+.6*W,b-.8*H,chalk);v.line(a+.6*W,b,a+.6*W,b-.8*H,chalk);});
  }
  v.line(a,b-H*height,a+width*W,b-H*height,ice,2);
  v.line(a+width*W,b,a+width*W,b-H*height,gold,2);v.star(a+width*W,b-H*height,3.4,chalk);
  note(v,'Width '+num(width,3)+'    ·    Height '+num(height,3),.918);
}
add('capital','The grid is one unit across and one unit high, so the shaded fraction gives the product.',(v,x)=>rectangle(v,.6+.3*x,.8-.6*x,false));
add('capital','The gold measuring axis turns while the projections of the two fixed hands slide along it.',(v,x)=>{
  const a=v.w/2,b=v.h*.44,r=min(v.w*.33,v.h*.344),t=x*d;
  v.circle(a,b,r,grid);
  v.line(...turn(a,b,r*1.13,t),...turn(a,b,-r*1.13,t),gold,1.5);
  for(const side of [1,-1]){
    const p=turn(a,b,side*r,0),q=turn(a,b,side*r*cos(t),t);
    v.arrow(a,b,...p,ice);dash(v,()=>v.line(...p,...q,mist));v.star(...q,3.8,gold);
  }
  note(v,'Shadow length   '+num(abs(cos(t))),.92);
});
add('capital','The two squares have side lengths equal to the two shares, so their combined area is the denominator.',(v,x)=>{
  const s=min(v.w*.4,v.h*.608),b=v.h*.756,c=v.ctx;
  for(const [i,k,col,label] of [[.27,x,ice,'Horizontal'],[.73,1-x,gold,'Vertical']]){
    const a=v.w*i;
    c.strokeStyle=faint;c.strokeRect(a-s/2,b-s,s,s);
    c.fillStyle=col+'75';c.fillRect(a-s/2,b-s*k,s*k,s*k);
    v.line(a-s/2,b,a-s/2+s*k,b,col,2.6);
    v.text(label,a,v.h*.91,mist,12);v.text('Area  '+num(k*k,3),a,v.h*.08,col,12);
  }
});
add('capital','The two-axis score grows with the power while the unison score stays at four.',(v,x,y)=>{
  rows(v,[['Two axes',y,ice],['Unison',4,gold]],6,true);
});

// The circular weights are evaluated independently of the graph's Bessel
// approximation. On the displayed range K ≤ 6 the trapezoidal rule on
// 64 uniformly spaced angles agrees to floating-point precision.
const directions=Array.from({length:64},(_,i)=>cos(2*PI*i/64));
function moments(k){
  let total=0,first=0;
  for(const c of directions){
    const weight=Math.exp(k*c);
    total+=weight;first+=c*weight;
  }
  return [total/64,k===0?0:first/total];
}
const R=k=>moments(k)[1];
const q=R(1),slope=k=>k/(3*R(k));

// Link adaptation
add('clr','Each spoke’s length shows its circular weight relative to the longest spoke, and the horizontal arrow is the weighted mean.',(v,x,y)=>{
  const a=v.w*.5,b=v.h*.45,r=min(v.w*.372,v.h*.37);
  v.circle(a,b,r,grid);
  directions.forEach((c,i)=>{
    const len=Math.exp(x*(c-1)),p=turn(a,b,r*len,i*2*PI/64);
    v.line(a,b,...p,ice+'96',1.4);v.circle(...p,1.6,ice,true);
  });
  v.arrow(a,b,a+r*y,b,gold,3);v.star(a+r*y,b,3.6,gold);
  note(v,'Weighted mean   '+num(y,3),.92,gold);
});
add('clr','The longer bar decides the direction of change, with reward pulling up and maintenance pulling down.',(v,x)=>{
  rows(v,[['Reward',.8*R(x),ice],['Maintenance',x/3,gold]],1,true);
});
add('clr','The two rays are the initial tangents to the reward and cost curves near a zero link.',(v,x)=>{
  const {X,Y,curve}=plot(v,0,.1,0,.1);
  curve(t=>2*t/x,gold);
  dash(v,()=>curve(t=>.4*t,ice));
  v.star(X(.1),Y(.04),3,ice);
  note(v,'Blue reward slope  0.4',.1,ice);note(v,'Gold cost slope  '+num(2/x,3),.91,gold);
});
add('clr','The gold line marks one third and the dot follows the decreasing response per unit strength.',(v,x,y)=>{
  const {X,Y,curve,pin}=plot(v,0,5,.1,.55);
  v.line(X(0),Y(1/3),X(5),Y(1/3),gold,2);
  curve(t=>t===0?.5:R(t)/t);pin(x,y);
  v.circle(X(0),Y(.5),3.6,sea,true);v.circle(X(0),Y(.5),3.6,ice);
  note(v,'Positive solution near 2.17',.1);note(v,'Strength from 0 to 5',.92,mist);
});
add('clr','The arrow shows the local downhill direction on the potential with perfect agreement held fixed.',(v,x)=>{
  const {X,Y,curve,pin}=plot(v,0,4,-.2,.36);
  const f=k=>k*k/6-Math.log(moments(k)[0]);
  curve(f);pin(x,f(x));
  const drift=R(x)-x/3;
  if(abs(drift)>1e-6){
    const t=x+Math.sign(drift)*min(abs(2.172476152879059-x),.5);
    v.arrow(X(x),Y(f(x)),X(t),Y(f(t)),gold,2.8);
  }
  note(v,'Link rate   '+num(drift,3),.1,gold);
  note(v,'Strength from 0 to 4',.92,mist);
});
add('clr','The free speed gap is fixed while the combined pull depends on strength, even as the strength itself changes.',(v,x,y)=>{
  rows(v,[['Free gap speed',1.2,mist],['Combined pull',2*x*sin(.4),ice],['Gap speed left over',y,gold]],1.65);
});
add('clr','The two local rates coincide at a clean break, where the reminder has no remaining strength to act through.',(v,x)=>{
  rows(v,[['With reminder',.9*R(x)-x/3,ice],['Without reminder',-x/3,rose]],.17);
});
add('clr','The middle correction is positive while its two neighbours pay equal shares before clipping.',(v,x,y)=>{
  fourNodes(v,[[num(-x/3),rose,6*x],[num(y),gold,12*x],[num(-x/3),rose,6*x]],[ice,ice,gold,gold]);
  note(v,'Link corrections',.113,mist);
  note(v,'Total correction   0',.83);
});

// Joint ascent
add('ascent','The dashed corner marks the old rectangle, with the lost strip in pink and the added strip in gold.',(v,x)=>{
  rectangle(v,.6+.2*x,.8-.3*x,true);
});
function bowl(v,lo,hi,start,end,heading,footing){
  const {X,Y,curve,pin}=plot(v,lo,hi,0,max(lo*lo,hi*hi));
  curve(t=>t*t);
  if(start!==end){
    dash(v,()=>v.line(X(start),Y(start*start),X(end),Y(end*end),mist));
    pin(start,start*start,blue);
  }
  pin(end,end*end);
  note(v,heading,.095);note(v,footing,.919,gold);
  return {X,Y};
}
add('ascent','On a bowl of height equal to position squared, the gold bead sits where the slope matches the slider.',(v,x)=>{
  const t=x/2,{X,Y}=bowl(v,-2,2,t,t,'Position   '+num(t),'Downhill velocity   '+num(-x));
  const a=max(-2,t-.46),b=min(2,t+.46),z=s=>t*t+x*(s-t);
  v.line(X(a),Y(z(a)),X(b),Y(z(b)),gold,1.6);
  if(x!==0)v.arrow(X(t),Y(t*t),X(t*.7),Y(z(t*.7)),gold,2.8);
});
add('ascent','Multiplying the cost slope by the response recovers the original maintenance term.',(v,x,y)=>{
  rows(v,[['Response',R(x),ice],['Cost slope',y,gold],['Their product',x/3,chalk]],1.56,true);
});
add('ascent','Each hand contributes a squared pull, and the adaptive link adds its own weighted square.',(v,x)=>{
  const force=sin(x*d)**2;
  rows(v,[['First hand',force,ice],['Second hand',force,blue],['Adaptive link',q*(cos(x*d)-1/(3*q))**2,gold]],1.38,true);
});
add('ascent','The dashed circle marks unit length while the gold tip moves out along the direction of the blue hand.',(v,x,y)=>{
  const a=v.w*.333,b=v.h*.46,r=min(v.w*.266,v.h*.333);
  dash(v,()=>v.circle(a,b,r,grid));
  v.line(a-r,b,a+2*r,b,faint);
  v.arrow(a,b,a+r,b,ice,4.3);
  v.line(a,b,a+r*x,b,gold,1.6);v.star(a+r*x,b,4.4,gold);
  v.line(a,b+9,a,b+17,mist);v.line(a+r,b+9,a+r,b+17,mist);v.line(a+2*r,b+9,a+2*r,b+17,mist);
  for(let k=0;k<=2;k++)v.text(String(k),a+k*r,b+32,mist,12);
  note(v,'Length   '+num(x),.087,gold);note(v,'Score slope   '+num(y,3),.914);
});
add('ascent','The square stays positive while the signed multiplier determines which way the contribution points.',(v,x,y)=>{
  rows(v,[['Squared mismatch',(1+1/(3*q))**2,mist],['Rate × response',x*q,ice],['Contribution',y,y<0?rose:gold]],3.12);
});
add('ascent','The blue starting point and the gold Euler proposal lie on the same bowl, joined by a dashed comparison line.',(v,x,y)=>{
  const t=1-2*x;
  bowl(v,-3,3,1,t,'Proposed position   '+num(t),y<0?'Reject   ·   keep position 1':'Accept   ·   gain '+num(y));
});
add('ascent','Holding the state fixed keeps the internal gain constant while external work can reverse the total.',(v,x,y)=>{
  const internal=2+1/(9*q);
  rows(v,[['Internal gain',internal,ice],['Work',y,y<0?rose:gold],['Total rate',internal+y,chalk]],6.3);
});
