import {
  AQUA, GOLD, ICE, MUTED, SKY, alpha, begin, dot, glow, label, line, mark, ring, surface,
} from '../matter/art.js';
import {cap} from '../matter/physics.js';
import {energyPlot, surfacePlot} from './plots.js';

const tones=[GOLD,ICE,AQUA];
const radius=6;
const background='#040b14';

// A fixed, logarithmically compressed density scale for the entire flight.
// Colour stops are in projected electrons per squared Bohr radius.
const ramp=[[0,4,11,20],[.00035,4,15,30],[.0018,7,27,56],[.009,14,54,110],
  [.035,16,104,158],[.095,20,165,193],[.19,78,215,207],[.3,192,246,210],
  [.41,255,222,153],[.55,255,251,232]];

function cloudPainter(projector) {
  const count=65536, rgb=new Uint32Array(count), lines=new Uint32Array(count);
  // Palette indices follow density. The subtle isolines mark actual levels.
  for(let i=0,j=0;i<count;i++) {
    const d=.55*i/(count-1);
    while(j<ramp.length-2 && ramp[j+1][0]<d) j++;
    const [a,r,g,b]=ramp[j], [e,R,G,B]=ramp[j+1];
    const f=Math.log((1+1000*d)/(1+1000*a))/Math.log((1+1000*e)/(1+1000*a));
    rgb[i]=0xff000000 | Math.round(r+f*(R-r)) | (Math.round(g+f*(G-g))<<8) | (Math.round(b+f*(B-b))<<16);
    lines[i]=Math.round(1e6*Math.min(...[.002,.009,.035,.095,.19,.30].map(level=>Math.abs(level-d))));
  }
  let sprite,img,g,pixels,radial,values,key;
  return function draw(ctx,s,w,h,cy,k,dpr) {
    const span=Math.min(w,14*k), half=Math.min(cy,4*k,h*.315);
    const W=Math.max(1,Math.min(1050,Math.round(span*dpr)));
    const H=Math.max(1,Math.round(W*half/span));
    const token=[W,H,span/k,half/k].join(',');
    const n=projector.n;
    if(key!==token) {
      key=token;
      sprite=surface(W,H);
      g=sprite.getContext('2d');
      img=g.createImageData(W,H);
      pixels=new Uint32Array(img.data.buffer);
      radial=new Float64Array(n*H);
      values=new Float32Array(W*H);
      for(let j=0;j<H;j++) radial.set(projector.radial((j+.5)*half/(H*k)),n*j);
    }
    const {axial}=projector.section(s.x);
    for(let i=0;i<W;i++) {
      const coeff=axial(((i+.5)/W-.5)*span/k);
      for(let j=0;j<H;j++) {
        let d=0;
        const q=n*j;
        for(let m=0;m<n;m++) d+=coeff[m]*radial[q+m];
        values[W*j+i]=Math.max(0,d);
      }
    }
    for(let j=0;j<H;j++) for(let i=0;i<W;i++) {
      const m=j*W+i, v=values[m];
      const index=Math.min(count-1,Math.floor(v*(count-1)/.55));
      const colour=rgb[index];
      if (v<.0015 || v>.32) {
        pixels[m]=colour;
        continue;
      }
      const delta=Math.abs(v-values[i?m-1:m])+Math.abs(v-values[j?m-W:m]);
      const q=cap(1-lines[index]/(1e6*delta+.01))*.35;
      const r=colour&255, g=(colour>>8)&255, b=(colour>>16)&255;
      pixels[m]=0xff000000 | (r+q*(201-r)) | ((g+q*(240-g))<<8) | ((b+q*(255-b))<<16);
    }
    g.putImageData(img,0,0);
    ctx.save();
    ctx.translate(w/2,cy);
    for(let side=0;side<2;side++) {
      ctx.drawImage(sprite,-span/2,0,span,half);
      ctx.scale(1,-1);
    }
    ctx.restore();
    // Fade the cropping edges without changing the density readout.
    for(const sign of [-1,1]) {
      const fade=ctx.createLinearGradient(0,cy+sign*half*.68,0,cy+sign*half);
      fade.addColorStop(0,alpha(background,0));
      fade.addColorStop(1,background);
      ctx.fillStyle=fade;
      ctx.fillRect(0,cy+sign*half*.68,w,sign*half*.32);
    }
  };
}

function nucleus(g,x,y,r,colour,symbol,font) {
  glow(g,x,y,5*r,colour,.32);
  ring(g,x,y,r*1.45,alpha('#071529',.65),1);
  ring(g,x,y,r*1.45+.9,alpha(ICE,.58),.9);
  const shine=g.createRadialGradient(x-r*.34,y-r*.4,r*.05,x,y,r);
  shine.addColorStop(0,'#ffffff');
  shine.addColorStop(.24,colour);
  shine.addColorStop(.75,'#144052');
  shine.addColorStop(.93,'#05192e');
  shine.addColorStop(1,colour);
  dot(g,x,y,r,shine);
  const dy=r*2.1+font;
  line(g,x,y-r*1.65,x,y-dy+font*.6,alpha(background,.9),1.7);
  line(g,x,y-r*1.65,x,y-dy+font*.6,alpha(colour,.84),.75);
  g.save();
  g.font='600 '+font+'px ui-monospace,monospace';
  g.textAlign='center';g.textBaseline='middle';
  g.lineJoin='round';
  g.strokeStyle='#041323';g.lineWidth=4;
  g.strokeText(symbol,x,y-dy);
  g.fillStyle=colour;g.fillText(symbol,x,y-dy);
  g.restore();
}

function trails(g,s,w,h,k,top,bottom,font) {
  const span=Math.max(s.time,16);
  const at=t=>top+(bottom-top)*(s.time-t)/span;
  const px=z=>w/2+k*z;
  const height=bottom-top;
  const left=Math.min(w*.112,63);
  const right=w-left;
  const ticks=span<26?5:span<51?10:20;
  g.save();
  for(let z=-5;z<=5;z++) {
    const x=px(z);
    line(g,x,top,x,bottom,alpha(SKY,z===0?.24:.105));
    line(g,x,bottom,x,bottom+(z===0?5:3),alpha(ICE,.6));
  }
  for(let t=0;t<s.time-.75;t+=ticks) {
    const y=at(t);
    line(g,left,y,right,y,alpha(SKY,.125));
    if(height>94 && y-top>=14) label(g,t+' fs',left-9,y,MUTED,'right',font-1);
  }
  for(let z=-4;z<=4;z+=2) label(g,String(z),px(z),bottom+14,MUTED,'center',font-1);
  if (w>=240) label(g,'a₀',right+3,bottom+14,MUTED,'left',font-1);
  const past=s.history;
  tones.forEach((colour,i)=>{
    const wash=g.createLinearGradient(0,top,0,bottom);
    wash.addColorStop(0,colour);
    wash.addColorStop(.78,alpha(colour,.88));
    wash.addColorStop(1,alpha(colour,.58));
    g.lineJoin='round';
    g.beginPath();
    for (const row of past) g.lineTo(px(row.x[i]),at(row.time));
    g.strokeStyle=wash;
    g.lineWidth=1.75;
    g.shadowBlur=9;g.shadowColor=colour;
    g.stroke();g.shadowBlur=0;
    const every=height>100?17:34;
    for(let j=0;j<past.length;j+=every) {
      const v=past[j];
      dot(g,px(v.x[i]),at(v.time),1.75,colour);
    }
    dot(g,px(s.x[i]),top,3,colour);
    glow(g,px(s.x[i]),top,15,colour,.5);
  });
  // The initial velocity vectors occupy only the unused part of the plot.
  // Their scale is the distance travelled in three fs at constant velocity.
  if(s.time<7 && height>=55) {
    g.globalAlpha=cap((7-s.time)/3);
    const y=top+height*.65;
    label(g,'Launch · a₀/fs',w/2,y-height*.15,MUTED,'center',font);
    tones.forEach((colour,i)=>{
      const x=px(past[0].x[i]), v=s.initialV[i], x1=x+3*k*v;
      dot(g,x,y,2,colour);
      if(Math.abs(x1-x)>3) {
        line(g,x,y,x1,y,colour,1.5);
        for(const q of [-1,1]) line(g,x1,y,x1-Math.sign(v)*3.7,y+q*2.6,colour,1.4);
      }
      if(w>300) label(g,v.toFixed(2),x,y+font*1.35,colour,'center',font-1);
    });
  }
  g.restore();
}

function chamber(g,s,p,{width:w,height:h,dpr=1},paint) {
  const short=h<165;
  const k=Math.min(w/(radius*2),h*.2), cy=Math.round((short ? .36 : .30)*h*dpr)/dpr;
  const top=(short ? .645 : .60)*h, bottom=h-Math.max(23,.055*h);
  const px=z=>w/2+k*z;
  const font=cap(Math.min(w/45,h/30),10,14);
  const small=w<490 || h<300;
  const margin=Math.max(12,w*.045);
  paint(g,s,w,h,cy,k,dpr);
  const xs=s.x.map(px);
  const dy=Math.min(1.06*k,h*.165);
  const r=cap(k*.135,4,14);
  // The top of the history always shares the current horizontal coordinates.
  for(let i=0;i<3;i++) {
    const x=xs[i];
    const colour=tones[i];
    const fade=g.createLinearGradient(0,cy,0,top);
    fade.addColorStop(0,alpha(colour,0));fade.addColorStop(1,alpha(colour,.65));
    line(g,x,cy+r*1.5,x,top,fade,1.1);
    nucleus(g,x,cy,r,colour,i===2?p.isotope:'H',short?font:font+2);
  }
  for (let i=0;i<2;i++) {
    const a=xs[i], b=xs[i+1], y=cy+dy, colour=i?AQUA:GOLD;
    const value=((b-a)/k).toFixed(2);
    const wide=(b-a)>font*6.9;
    const text=wide?value+' a₀':value;
    if(b-a<font*3.2) continue;
    const half=font*(wide?2.45:1.45);
    const mid=(a+b)*.5;
    for(const [x,q] of [[a,-1],[b,1]]) {
      line(g,x,y-3,x,y+3,alpha(colour,.9));
      line(g,x,y,mid+q*half,y,alpha(colour,.55));
    }
    label(g,text,mid,y,ICE,'center',font);
  }
  line(g,margin,top,w-margin,top,alpha(SKY,.35),.8);
  trails(g,s,w,h,k,top,bottom,font);
  const out=s.exit==='return'?'H₂ + '+p.isotope:s.exit==='exchange'?p.isotope==='D'?'H + HD':'H + H₂':'';
  const stage=s.exit==='return'?'Rebound':s.exit==='exchange'?'Exchange':s.exit?'Unresolved':'H₂ + '+p.isotope;
  const title=out&&!small?stage+' · '+out:stage;
  const y=short?9:Math.max(15,h*.05);
  label(g,title,margin,y,s.exit=== 'exchange'?AQUA:ICE,'left',font+1);
  label(g,s.time.toFixed(2)+' fs',w/2,y,ICE,'center',font+1);
  const row=s.history.at(-1);
  const energy=small?'E '+s.energy.toFixed(2):'T '+row.T.toFixed(2)+' · V '+row.V.toFixed(3)+' kcal/mol';
  label(g,energy,w-margin,y,MUTED,'right',font);
  if(!small) {
    label(g,'ρ · projection',margin,top-font,MUTED,'left',font-1);
    label(g,'Trails ↓ past',w-margin,top-font,MUTED,'right',font-1);
  }
  if(s.probe?.kind==='chamber') {
    const {z,r}=s.probe;
    if(Math.abs(r*k)<cy) mark(g,px(z),cy+r*k);
  }
  return (x,y)=>{
    const z=(x*w-w/2)/k, r=(y*h-cy)/k;
    if(y*h>top || Math.abs(z)>7 || Math.abs(r)>7) return null;
    return {x:.5+z/14,y:.5+r/14};
  };
}

export function collisionRenderer(canvas,model,projector) {
  const g=canvas.getContext('2d');
  let paint,map,pick;
  return {
    draw(s,p,info) {
      begin(g,info);
      if(info.view==='map') {
        map??=surfacePlot(model);
        pick=map(g,s,p,info);
      } else if(info.view==='energy') pick=energyPlot(g,s,p,info,model.data.saddle_kcal);
      else {
        paint??=cloudPainter(projector);
        pick=chamber(g,s,p,info,paint);
      }
    },
    pick(x,y){return pick?.(x,y) ?? null;},
  };
}
