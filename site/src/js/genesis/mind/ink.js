// CSS pixel primitives. Alpha is always explicit so that overdraw on a
// high-density display does not change the visual weight of a mark.
import {TAU,clamp} from './garden.js';

export const sun='#ffc27d', rain='#72cfff', mint='#74f6da', lilac='#bb9bff',
  rose='#ff9a99', moon='#e6f8fe', faint='#87a2b9', deep='#040b14';
const hex = Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));
export const ink = (color,a) => color+hex[Math.round(clamp(a)*255)];
export const polar = (x,y,r,a) => [x+r*Math.sin(a),y-r*Math.cos(a)];
export const mix = (x,y,f) => x+(y-x)*f;
export const sign = v => (v>0 ? '+' : '')+v.toFixed(2);

export function layer(canvas, paint, pick) {
  const c = canvas.getContext('2d');
  return {
    draw(s,p,info) {
      const {width:w,height:h,dpr=1}=info;
      if (!(w>0 && h>0)) return;
      const W=Math.max(1,Math.round(w*dpr)), H=Math.max(1,Math.round(h*dpr));
      if(canvas.width!==W || canvas.height!==H){ canvas.width=W; canvas.height=H; }
      c.setTransform(W/w,0,0,H/h,0,0);
      c.save();
      c.fillStyle=deep;
      c.fillRect(0,0,w,h);
      c.lineCap='round'; c.lineJoin='round';
      c.textBaseline='middle';
      paint(c,w,h,s,p,info);
      c.restore();
    },
    ...(pick ? {pick} : {})
  };
}

export function glow(c,x,y,r,color,alpha,ratio=1) {
  if(r<=0 || alpha<=0) return;
  c.save();
  c.translate(x,y);
  c.scale(1,ratio);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,ink(color,alpha));
  g.addColorStop(.22,ink(color,alpha*.57));
  g.addColorStop(.62,ink(color,alpha*.12));
  g.addColorStop(1,ink(color,0));
  c.fillStyle=g;
  c.fillRect(-r,-r,2*r,2*r);
  c.restore();
}

export function dot(c,x,y,r,color,alpha=1) {
  if(r<=0) return;
  c.beginPath();
  c.arc(x,y,r,0,TAU);
  c.fillStyle=ink(color,alpha);
  c.fill();
}

export function bead(c,x,y,r,color,alpha=1) {
  glow(c,x,y,r*6,color,.56*alpha);
  dot(c,x,y,r*1.35,color,alpha*.4);
  dot(c,x,y,r,color,alpha);
  dot(c,x,y,r*.62,moon,alpha);
}

export function circle(c,x,y,r,color,alpha,width=1,start=0,end=TAU) {
  if(r<=0) return;
  c.beginPath();
  c.arc(x,y,r,start,end);
  stroke(c,color,alpha,width);
}

export function stroke(c,color,alpha=1,width=1) {
  c.strokeStyle=ink(color,alpha); c.lineWidth=width; c.stroke();
}

export function path(c,coords,color,alpha,width=1) {
  c.beginPath();
  for(let i=0;i<coords.length;i++){
    const [x,y]=coords[i];
    if(i) c.lineTo(x,y); else c.moveTo(x,y);
  }
  stroke(c,color,alpha,width);
}

export function label(c,txt,x,y,color=moon,size=12,align='center',bold=500) {
  c.textAlign=align;
  c.font=bold+' '+size+'px "IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace';
  c.fillStyle=color;
  c.fillText(txt,x,y);
}

export function lens(c,x,y,r,angle,color) {
  // The axis points along the measured phase in screen coordinates.
  c.save(); c.translate(x,y); c.rotate(angle);
  c.beginPath();
  c.ellipse(0,0,.48*r,r,0,0,TAU);
  c.fillStyle=ink(color,.31); c.fill();
  stroke(c,color,.81,.9);
  path(c,[[0,0],[0,-r]],moon,.8,1);
  c.restore();
}

export function scale(c,x,y,r,count,major,color=faint,offset=0,length=.05) {
  c.beginPath();
  for(let i=0;i<count;i++){
    const a=TAU*i/count+offset;
    c.moveTo(...polar(x,y,r,a));
    c.lineTo(...polar(x,y,r*(1+length*(i%major ? .32 : 1)),a));
  }
  stroke(c,color,.43,.75);
}

export function cubic(c,p,q,u,v) {
  c.beginPath(); c.moveTo(...p); c.bezierCurveTo(...q,...u,...v);
}

export function along(p,q,u,v,t) {
  const a=1-t, b=a*a*a, d=3*a*a*t, e=3*a*t*t, f=t*t*t;
  return [b*p[0]+d*q[0]+e*u[0]+f*v[0], b*p[1]+d*q[1]+e*u[1]+f*v[1]];
}

export function softPath(c,coords,color,width=1.6) {
  path(c,coords,color,.08,width*6);
  path(c,coords,color,.22,width*2.4);
  path(c,coords,color,.94,width);
}
