import {
  AQUA, GOLD, ICE, MUTED, PINK, SKY, alpha, dot, glow, label, line, mark, ring, surface,
} from '../matter/art.js';
import {cap} from '../matter/physics.js';
import {separation} from './dynamics.js';

const red='#ff8d82';
const palette=[[4,32,64],[8,67,104],[11,116,135],[55,148,150],[190,165,103],
  [210,105,78],[125,58,75],[65,32,61],[27,18,41]];

// Render a field slice once per size and launch energy. The accessible
// contour is V = the actual conserved launch energy, not the saddle height.
function terrain(model,box,energy,dpr) {
  const W=Math.min(1200,Math.ceil(box.w*dpr)), H=Math.min(850,Math.ceil(box.h*dpr));
  const img=surface(W,H), ctx=img.getContext('2d'), frame=ctx.createImageData(W,H);
  const a=new Float32Array(W*H);
  const {lo,hi}=box;
  for(let j=0;j<H;j++) for(let i=0;i<W;i++) {
    const v=model.field(lo+(i+.5)/W*(hi-lo),hi-(j+.5)/H*(hi-lo));
    a[j*W+i]=v?.V ?? NaN;
  }
  for(let j=0;j<H;j++) for(let i=0;i<W;i++) {
    const index=j*W+i, v=a[index];
    if(!Number.isFinite(v)) continue;
    const prev=i?a[index-1]:v, above=j?a[index-W]:v;
    const dx=Number.isFinite(prev)?v-prev:0, dy=Number.isFinite(above)?v-above:0;
    const slope=Math.max(.00001,Math.hypot(dx,dy));
    const p=cap(v/5,0,palette.length-1), k=Math.min(palette.length-2,Math.floor(p));
    const f=p-k;
    const step=v<30?2:10;
    const iso=.30*cap(1-Math.abs(Math.round(v/step)*step-v)/(slope*1.25*dpr));
    const threshold=cap(1-Math.abs(v-energy)/(slope*2*dpr));
    const light=(v>energy?.60:1)*(1+.22*(dx+dy)/(slope+.12));
    for(let c=0;c<3;c++) {
      const raw=(palette[k][c]*(1-f)+palette[k+1][c]*f)*light;
      const shade=raw+(185-raw)*iso;
      frame.data[4*index+c]=shade+([255,195,116][c]-shade)*threshold;
    }
    frame.data[4*index+3]=255;
  }
  ctx.putImageData(frame,0,0);
  return img;
}

function polyline(g,xy,colour,weight,dash=[]) {
  g.beginPath();
  for(const [x,y] of xy) g.lineTo(x,y);
  g.lineWidth=weight;
  g.lineJoin='round';
  g.strokeStyle=colour;
  g.setLineDash(dash);
  g.stroke();
  g.setLineDash([]);
}
function axes(x,y,w,h,lo,hi) {
  return {x,y,w,h,lo,hi,
    at:(a,b)=>[x+w*(a-lo)/(hi-lo),y+h*(hi-b)/(hi-lo)],
    hit:(u,v)=>u>=x && u<=x+w && v>=y && v<=y+h,
    sample:(u,v)=>[lo+(hi-lo)*(u-x)/w,hi-(hi-lo)*(v-y)/h],
  };
}

export function surfacePlot(model) {
  const {checks,saddle,saddle_kcal,knots,shortIndex}=model.data;
  const archived=checks.offgrid.slice(0,checks.columns.length);
  const lo=knots[0], hi=knots.at(-1), joint=knots[shortIndex];
  let cache;
  return function draw(g,s,p,{width:w,height:h,dpr=1}) {
    const compact=w<540 || h<315, size=compact?10:cap(w/70,11,14);
    const x=compact?34:w*.065, y=compact?32:h*.11;
    const a=axes(x,y,w-x*1.57,h-y-(compact?32:h*.115),lo,hi);
    const [cx,cy]=a.at(joint,joint);
    const split=compact?33:Math.max(45,.055*w);
    const b=axes(cx+split,a.y+size*2.5,a.x+a.w-cx-split,cy-a.y-size*5.15,1.25,joint);
    const key=[w,h,dpr,s.energy].join('/');
    const inset=b.w>85 && b.h>44;
    if(cache?.key!==key) cache={key,A:terrain(model,a,s.energy,dpr),B:inset?terrain(model,b,s.energy,dpr):null};
    const [r1,r2]=separation(s);
    const history=s.history.map(({x})=>[x[1]-x[0],x[2]-x[1]]);
    const q=s.probe?.kind==='map'?s.probe:null;
    const title=q?model.field(q.a,q.b):s.f;
    const value=title?'V '+title.V.toFixed(2)+' kcal/mol':'Outside grid';
    label(g,compact?'r₂₃ · a₀':'Incoming gap r₂₃ · a₀',x,y*.52,AQUA,'left',size);
    label(g,value,a.x+a.w,y*.52,ICE,'right',size);
    if(!compact) label(g,'amber edge  ·  V = E',w*.5,y*.52,GOLD,'center',size);
    for(const box of inset?[a,b]:[a]) {
      const zoom=box===b;
      const {x,y,w:width,h:height}=box;
      g.drawImage(zoom?cache.B:cache.A,x,y,width,height);
      if(zoom) {
        label(g,compact?'Saddle · '+saddle_kcal.toFixed(2):'Saddle · '+saddle_kcal.toFixed(2)+' kcal/mol',
          x,y-1.3*size,GOLD,'left',size);
        if(width>size*28) label(g,'R1 path ┄',x+width,y-1.3*size,MUTED,'right',size);
      }
      const ticks=zoom?[1.4,1.8,2.2]:[1,2,3,4,5,6,7];
      for(const n of ticks) {
        const [u,v]=box.at(n,n);
        line(g,u,y+height,u,y+height+4,alpha(MUTED,.58));
        line(g,x-4,v,x,v,alpha(MUTED,.58));
        label(g,String(n),u,y+height+size,MUTED,'center',size-1);
        label(g,String(n),x-6,v,MUTED,'right',size-1);
      }
      g.save();
      g.beginPath(); g.rect(x,y,width,height); g.clip();
      polyline(g,archived.map(([a,b])=>box.at(a,b)),alpha(ICE,.8),1.35,[3,4]);
      const path=history.map(([a,b])=>box.at(a,b));
      polyline(g,path,'#102230',3.5);
      polyline(g,path,ICE,1.65);
      const [sx,sy]=box.at(...saddle);
      ring(g,sx,sy,compact?3.25:5,GOLD,1.5);
      const [u,v]=box.at(r1,r2);
      glow(g,u,v,20,AQUA,.66);
      dot(g,u,v,5,'#042137');
      ring(g,u,v,5,AQUA,1.5);
      dot(g,u,v,2.6,ICE);
      if(q) mark(g,...box.at(q.a,q.b),GOLD);
      g.restore();
    }
    const bottom=Math.min(h-7,a.y+a.h+2.45*size);
    label(g,compact?'r₁₂ · a₀':'Original gap r₁₂ · a₀',a.x,bottom,GOLD,'left',size);
    label(g,'E '+s.energy.toFixed(2)+' kcal/mol',a.x+a.w,bottom,ICE,'right',size);
    return (x,y)=>{
      const u=x*w,v=y*h;
      const target=inset&&b.hit(u,v)?b:a.hit(u,v)?a:null;
      if(!target) return null;
      const [r1,r2]=target.sample(u,v);
      if(!model.field(r1,r2)) return null;
      return {x:cap((r1-lo)/(hi-lo)),y:cap((r2-lo)/(hi-lo))};
    };
  };
}

// Values are sampled at the recorded time, including a fractional last tick.
export function energyPlot(g,s,p,{width:w,height:h},saddle) {
  const compact=w<540 || h<320, font=compact?10:cap(w/70,11,14);
  const left=compact?34:Math.max(50,w*.065), right=w-left;
  const span=Math.max(12,s.time);
  const px=t=>left+(right-left)*t/span;
  const q=s.probe?.kind==='energy'?s.probe.index:s.history.length-1;
  const current=s.history[q];
  const time=t=>t===null?'—':t.toFixed(2);
  const height=h/2-5.4*font;
  for(let panel=0;panel<2;panel++) {
    const y=panel*h/2+font*2.7, base=y+height;
    const top=panel?2.4:Math.ceil((Math.max(s.energy,saddle)+1)/5)*5;
    const py=v=>base-v*height/top;
    for(let k=0;k<=4;k++) {
      const cy=py(k*top/4);
      line(g,left,cy,right,cy,alpha(SKY,k===0?.25:.15));
      if(k%2===0 && (k!==2 || height>68)) label(g,String(+((k*top/4).toFixed(2))),left-6,cy,MUTED,'right',font-1);
      const x=px(k*span/4);
      line(g,x,y,x,base,alpha(SKY,.13));
    }
    if(panel) {
      const first='r equal '+time(s.crossings[0]??null), next='K equal '+time(s.linkPass)+' fs';
      label(g,first,left,base+font*1.45,MUTED,'left',font);
      label(g,next,right,base+font*1.45,MUTED,'right',font);
    } else {
      g.setLineDash([3,4]);
      line(g,left,py(saddle),right,py(saddle),alpha(red,.8));
      g.setLineDash([]);
      line(g,left,py(s.energy),right,py(s.energy),alpha(ICE,.72));
      label(g,'Saddle '+saddle.toFixed(2),left,base+font*1.45,PINK,'left',font);
      label(g,'E '+s.energy.toFixed(3)+(compact?'':' kcal/mol'),right,base+font*1.45,ICE,'right',font);
    }
    for(const [t,colour] of [...s.crossings.map(t=>[t,MUTED]),[s.linkPass,AQUA]]) {
      if(t===null) continue;
      g.setLineDash([3,3]);
      line(g,px(t),y,px(t),base,alpha(colour,.85));
      g.setLineDash([]);
    }
    const lines=panel?[['K1','K₁₂',GOLD],['K2','K₂₃',AQUA]]:[['T',compact?'T':'Motion',SKY],['V',compact?'V':'Potential',GOLD]];
    const mid=px(current.time);
    line(g,mid,y,mid,base,alpha(ICE,.36));
    for(const [i,[key,text,colour]] of lines.entries()) {
      const coords=s.history.map(v=>[px(v.time),py(v[key])]);
      g.save();
      g.shadowColor=colour;g.shadowBlur=6;
      polyline(g,coords,colour,1.7);
      g.restore();
      const y0=py(current[key]);
      dot(g,mid,y0,3.6,background);
      ring(g,mid,y0,3.6,colour,1.3);
      label(g,text+' '+current[key].toFixed(2),i?right:left,y-1.3*font,colour,i?'right':'left',font);
    }
    const title=panel?(p.frozen?'Frozen':compact?'Live':'Living links'):
      (s.probe?.kind==='energy'?'t ':w<270?'':'0–')+time(current.time)+' fs';
    label(g,title,w/2,y-1.3*font,ICE,'center',font);
  }
  return x=>{
    const t=(x*w-left)/(right-left)*span;
    if(t<0||t>s.time+.2) return null;
    const nearest=s.history.reduce((j,row,i)=>Math.abs(row.time-t)<Math.abs(s.history[j].time-t)?i:j,0);
    return {x:nearest/Math.max(1,s.history.length-1),y:.5};
  };
}

const background='#040b14';
