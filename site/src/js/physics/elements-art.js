import {metrics,value,scale,logLayers,radiusFraction,nearestRadius} from './elements-model.js';
import {volumeSamples,interpolate} from './periodic-table-model.js';

const ice='#91e9ec',gold='#ffdb9f',dim='#add0de',navy='#071523';
const thermal=[[38,76,139],[43,129,190],[60,205,198],[164,218,176],[248,201,122],[255,152,87]];
const diverging=[[85,174,255],[45,199,210],[75,94,117],[236,171,102],[255,129,96]];
export function tint(t,key) {
  const ramp=metrics[key].signed?diverging:thermal;
  const x=t*(ramp.length-1),low=Math.min(ramp.length-2,Math.floor(x));
  return ramp[low].map((a,i)=>Math.round(a+(x-low)*(ramp[low+1][i]-a))).join(',');
}
export function gradient(key) {
  return 'linear-gradient(90deg,'+Array.from({length:21},(_,i)=>'rgb('+tint(i/20,key)+')').join(',')+')';
}

// Spherical volume density sampled at pixel centres in a disc of radius 8 a₀.
// Logarithmic compression preserves low-density structure. The outer arcs and
// ticks lie outside this disc and are guides only, never inferred cloud data.
export function cloud(canvas,p,frame,sample=null) {
  const c=canvas.getContext('2d'),n=canvas.width,h=n/2,rad=.85*h;
  const rgb=c.createImageData(n,n);
  const vol=volumeSamples(p.radius,frame);
  // Cache samples at equal screen radii; positions outside [min r,max r] stay blank.
  const lookup=Array.from({length:2049},(_,i)=>{
    const v=interpolate(p.radius,vol,8*i/2048);
    if(v===null) return null;
    const a=1-(1+v*3e4)**(-.143), warm=a**3;
    return [6+98*a+165*warm,20+223*a,33+233*a-81*warm];
  });
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const x=i+.5-h,y=j+.5-h,r=Math.sqrt(x*x+y*y)/rad;
    if (r>1) continue;
    const colour=lookup[Math.round(r*2048)];
    if(!colour) continue;
    const k=(i+j*n)*4;
    rgb.data[k]=colour[0];rgb.data[k+1]=colour[1];rgb.data[k+2]=colour[2];rgb.data[k+3]=255;
  }
  c.putImageData(rgb,0,0);
  function circle(r,colour,weight=1) {
    c.beginPath(); c.arc(h,h,r,0,2*Math.PI);c.strokeStyle=colour;c.lineWidth=weight;c.stroke();
  }
  circle(rad,'#376376',1.5);circle(h*.95,'#34566b',1);
  for(let j=0;j<72;j++) {
    const t=Math.PI*j/36,x=h*Math.cos(t),y=h*Math.sin(t),v=j%6?.921:.883;
    c.beginPath();c.moveTo(h+x*v,h+y*v);c.lineTo(h+x*.949,h+y*.949);
    c.strokeStyle=j%6?'#527a8d':ice;c.lineWidth=j%6?1:2;c.stroke();
  }
  if (sample!==null && p.radius[sample]<=8) circle(rad*p.radius[sample]/8,gold,2);
}

function axes(canvas,ticks,wide=false) {
  const {width:w,height:h}=canvas.getBoundingClientRect();
  const ratio=Math.min(3,window.devicePixelRatio||1);
  canvas.width=w*ratio;canvas.height=h*ratio;
  const c=canvas.getContext('2d');c.scale(ratio,ratio);c.lineJoin='round';c.lineCap='round';
  const left=wide?59:39,right=w-16,base=h-29;
  const x=f=>left+(right-left)*f, y=f=>base-(base-14)*f;
  c.font='12px system-ui,sans-serif';
  function rule(x1,y1,x2,y2,colour) {
    c.strokeStyle=colour;c.lineWidth=1;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  }
  for (const [f,name] of ticks) {
    rule(left,y(f),right,y(f),'#274253');
    c.textAlign='right';c.fillStyle=dim;c.fillText(name,left-7,y(f)+4);
  }
  function tick(f,name) {c.textAlign='center';c.fillStyle=dim;c.fillText(name,x(f),base+20);}
  function trace(points,colour,dashed=false) {
    c.lineWidth=1.65;c.strokeStyle=colour;c.setLineDash(dashed?[4,4]:[]);c.beginPath();
    let draw=false;
    for(const [u,v] of points) {
      if (v===null) {draw=false;continue;}
      c[draw?'lineTo':'moveTo'](x(u),y(v)); draw=true;
    }
    c.stroke();c.setLineDash([]);
  }
  function mark(u,v,col,label) {
    const X=x(u);
    rule(X,10,X,base,col+'95');
    if (v!==null) {
      const Y=y(v);
      c.beginPath();c.arc(X,Y,4.8,0,Math.PI*2);c.fillStyle=navy;c.fill();c.lineWidth=2;c.strokeStyle=col;c.stroke();
    }
    if(label) {
      c.fillStyle=col;c.textAlign=u<.68?'left':'right';
      c.fillText(label,X+(u<.68?7:-7),v===null?28:y(v)+(v>.82?20:-12));
    }
  }
  return {tick,trace,mark,x,y,rule,c,base,pick:offset=>(offset-left)/(right-left)};
}
export function energyPlot(canvas,rows,key,selected,pinned) {
  const {bounds:[lo,hi],log}=metrics[key];
  const levels=log?Array.from({length:Math.round(Math.log10(hi/lo))+1},(_,i)=>lo*10**i):
    Array.from({length:6},(_,i)=>lo+(hi-lo)*i/5);
  if (lo<0) levels.push(0);
  const ticks=levels.map(n=>[scale(n,key),n>=1000?(n/1000)+'k':String(Math.round(n*10)/10)]);
  const {tick,trace,mark,rule,x,y,pick}=axes(canvas,ticks,log);
  const xpos=z=>(z-1)/(rows.length-1);
  for(const z of [1,20,40,60,80,100,118]) tick(xpos(z),z);
  if (lo<0) rule(x(0),y(.5),x(1),y(.5),'#668397');
  const points=rows.map(row=>[xpos(row.z),scale(value(row,key),key)]);
  trace(points,'#a0cbd6');
  const near=Math.abs(selected.z-pinned.z)<12;
  mark(...points[pinned.z-1],ice,near?'':pinned.symbol);
  mark(...points[selected.z-1],gold,selected.symbol);
  return offset=>Math.min(rows.length,Math.max(1,Math.round(1+pick(offset)*(rows.length-1))));
}
export function profilePlot(canvas,p,frame,second,idx) {
  const curve=(profile,snapshot)=>logLayers(profile,snapshot).map((v,i)=>[radiusFraction(profile.radius[i]),v]);
  const current=curve(p,frame),other=second?curve(second,second.frames.at(-1)):[];
  const high=Math.ceil(Math.max(...p.frames.flatMap(f=>logLayers(p,f)),...other.map(pair=>pair[1]))/4)*4;
  const {tick,trace,mark,pick}=axes(canvas,[0,1,2,3,4].map(i=>[i/4,i*high/4]));
  for(const r of [.00001,.001,.1,1,10]) tick(radiusFraction(r),r);
  const scaled=points=>points.map(([u,v])=>[u,v/high]);
  if (second) trace(scaled(other),ice,true);
  trace(scaled(current),gold);mark(...scaled(current)[idx],gold);
  return offset=>nearestRadius(p,pick(offset));
}
