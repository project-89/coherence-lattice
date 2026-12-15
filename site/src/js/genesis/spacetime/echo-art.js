import {response,resolution,span,sampleIndex,filterMax,searchMax} from './comb.js';
import {chart,clamp,resize,ground,glow,line,light,dot,label,ice,gold,rose,paper,lilac,dim,ink,grid} from './shared.js';

const colours=[gold,ice,'#80aaff',lilac];
function waterfall(c,s,p,w,h) {
  const compact=w<460||h<330,fs=compact?10:12;
  const {waves,q}=s.model;
  const x0=compact?68:95,x1=w-(compact?14:40);
  const center=(x0+x1)/2,d=(x1-x0)/resolution;
  const column=sampleIndex(s);
  const bottom=h-(compact?36:56),top=compact?24:36,step=(bottom-top)/4;
  const toY=p.compress?v=>Math.asinh(160*v)/Math.asinh(160):v=>v;
  const points=[];
  const stepTime=q.damping*span;
  for(let i=-2;i<=2;i++){
    const x=center+(x1-x0)*i/4;
    line(c,[[x,top],[x,bottom]],i===0?'#cee3ff52':grid);
    label(c,x,bottom+11,(i*.5*stepTime).toFixed(0),dim,fs);
  }
  label(c,center,h-(compact?8:18),'Local time (ms)',dim,fs);
  label(c,center,top*.5,p.compress?'Synthetic · asinh scale':'Synthetic · linear amplitude',paper,fs);
  for(let j=0;j<4;j++) {
    const v=waves[j],y0=top+step*(j+.5),scale=j===0?1:s.amplitude,colour=colours[j];
    glow(c,center,y0,step*1.7,colour+'12');
    label(c,x0-11,y0-6,j?'Echo '+j:'Input',colour,fs,'right');
    label(c,x0-11,y0+8,(j*q.delay).toFixed(0)+' ms',dim,fs-1,'right');
    const path=[];
    const y=k=>y0-step*.43*toY(v[k]*scale);
    for(let k=0;k<=resolution;k++)path.push([x0+k*d,y(k)]);
    // Height and colour both depend on the local packet. Fine contours
    // are reduced-gain copies of exactly the same displacement.
    c.save();c.globalCompositeOperation='lighter';
    for(let a=1;a<=8;a++){
      const band=path.map(([x,y])=>[x,y0+(y-y0)*a/9]);
      line(c,band,colour+'1f',.65);
    }
    for(const [width,alpha] of [[13,'0a'],[5,'19'],[1.3,'df']])line(c,path,colour+alpha,width);
    c.restore();
    points.push(path[column]);
  }
  const x=x0+column*d;
  line(c,[[x,top],[x,bottom]],'#d7f4ff83');
  for(let j=0;j<4;j++)light(c,...points[j],2.5,colours[j]);
  return {x0,x1};
}

function filterChart(c,s,w,h) {
  const {q,fmax,gamma}=s.model;
  const step=fmax>260?100:25;
  const xMax=filterMax(fmax);
  const b=chart(c,w,h,{xMax,yMax:1.05,xTicks:Array.from({length:xMax/step+1},(_,i)=>step*i),
    yTicks:[0,.25,.5,.75,1],ytitle:'Amplitude',xtitle:'Frequency (Hz)'});
  const {x,y,x1,y0,y1,fs}=b;
  const mode=gamma==='inf'?'Flat':'Thermal γ = '+gamma;
  label(c,x1,y0-(fs===10?17:27),mode,ice,fs,'right');
  const frequencies=[...Array.from({length:401},(_,i)=>i*xMax/400),q.corotation,q.frequency];
  frequencies.sort((a,b)=>a-b);
  for(let j=0;j<3;j++){
    const points=[],col=[gold,ice,lilac][j];
    for(const freq of frequencies){
      const shape=Math.exp(-.5*((freq-q.frequency)/q.width)**2),R=response(freq,q,gamma);
      points.push([x(freq),y([shape,R,shape*R][j])]);
    }
    line(c,points,col+'1c',8);
    line(c,points,col,1.7);
  }
  const f=s.frequency;
  const px=x(f);
  c.setLineDash([3,5]);line(c,[[px,y0],[px,y1]],ice);c.setLineDash([]);
  light(c,px,y(response(f,q,gamma)),4.3,ice);
  return {...b,xMax};
}
function recovery(c,s,p,group,w,h) {
  const primary=group.arms[p.filter],other=group.arms[p.filter==='flat'?'thermal':'flat'];
  const max=searchMax(s,p,group);
  const b=chart(c,w,h,{xMax:max,yMin:0,yMax:100,
    xTicks:[0,20,40,60,80,100].filter(t=>t<=max),yTicks:[0,20,40,60,80,100],
    ytitle:'Exceeding (%)',xtitle:'Injected horizon amplitude (%)'});
  const {x,y,x0,x1,y0,y1,fs}=b;
  label(c,x1,y0-(fs===10?17:27),p.cohort+' events',ice,fs,'right');
  c.setLineDash([4,5]);
  line(c,[[x0,y(90)],[x1,y(90)]],paper+'b8');
  line(c,[[x(11.8),y0],[x(11.8),y1]],lilac);
  c.setLineDash([]);
  label(c,x1-4,y(90)+12,'90%',paper,fs,'right');
  for(const [record,col] of [[other,gold],[primary,ice]]){
    const points=record.curve.map(([a,f])=>[x(a*100),y(f*100)]);
    line(c,points,col+'29',6);line(c,points,col,1.4);
    for(const [u,v] of points){dot(c,u,v,2.9,ink);dot(c,u,v,2.1,col);}
    light(c,x(record.limit90*100),y(90),4,col);
  }
  const caption=q=>q.gamma==='inf'?'Flat':'Thermal γ = '+q.gamma;
  label(c,x1-5,y(29),caption(primary),ice,fs,'right');
  label(c,x1-5,y(29)+fs+6,caption(other),gold,fs,'right');
  const a=s.amplitude;
  const [amp,frac]=primary.curve[s.row];
  line(c,[[x(a*100),y0],[x(a*100),y1]],rose+'ae');
  dot(c,x(amp*100),y(frac*100),7.5,ice,1.8);
  return b;
}
function events(c,s,p,group,w,h) {
  const max=group.events.length+1;
  const b=chart(c,w,h,{xMax:max,yMin:0,yMax:1.05,
    xTicks:Array.from({length:(max-1)/2},(_,i)=>2*i+2),yTicks:[0,.25,.5,.75,1],
    ytitle:'First echo norm',xtitle:'Event in archive order'});
  const {x,y,x1,y0,fs}=b;
  label(c,x1,y0-(fs===10?17:27),group.events[s.focus],ice,fs,'right');
  group.arms[p.filter].survival.forEach((v,i)=>{
    const px=x(i+1),py=y(v),active=s.focus===i,col=active?gold:ice;
    line(c,[[px,y(0)],[px,py]],col+'1f',8);
    line(c,[[px,y(0)],[px,py]],col,1.25);
    light(c,px,py,active?4.6:2.3,col);
    if(active)dot(c,px,py,8,gold,1.3);
  });
  return b;
}
export function echoRenderer(canvas,groupFor) {
  const c=canvas.getContext('2d');
  let bounds,w;
  return {
    draw(s,p,info) {
      resize(c,info);
      w=info.width;
      const h=info.height,group=groupFor(p);
      ground(c,w,h,s.seed);
      if(info.view==='train')bounds=waterfall(c,s,p,w,h);
      else if(info.view==='filter')bounds=filterChart(c,s,w,h);
      else if(info.view==='events')bounds=events(c,s,p,group,w,h);
      else bounds=recovery(c,s,p,group,w,h);
    },
    pick(x,y){return {x:clamp((x*w-bounds.x0)/(bounds.x1-bounds.x0)),y};}
  };
}
