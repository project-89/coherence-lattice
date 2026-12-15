import {AQUA,GOLD,ICE,MUTED,alpha,begin,dot,glow,label,line,mark,ring} from '../matter/art.js';
import {cap} from '../matter/physics.js';
import {cloud} from './light.js';
import {geometry,software} from './field.js';

const atom=[GOLD,ICE,AQUA], ink='#020a15';
export const pairNames=['AB','AC','BC'];
export const pairColors=[GOLD,'#d1a4ff',AQUA];
export const verdict=s=>({
  return:'Return · AB',exchange:'Exchange · '+pairNames[s.partner],gap:'Small gap · stop',
  budget:'Turn limit · stop',close:'Close approach · stop',range:'Range limit',solve:'Solver stopped',timeout:'Time limit',
})[s.exit]||'';

function trails(g,s,frame) {
  const {project}=frame;
  const rows=s.history;
  const since=Math.max(0,rows.length-130);
  // Equal increments in simulation time. The points mark each 1.2 fs.
  for(let j=0;j<3;j++){
    const colour=atom[j];
    let previous;
    for(let k=since;k<rows.length;k++){
      const {x}=rows[k];
      const xy=project(x[2*j],x[2*j+1]);
      const weight=(1-(rows.length-1-k)/130)**1.6;
      if(previous) {
        line(g,...previous,...xy,alpha(colour,.22*weight),3.8);
        line(g,...previous,...xy,alpha(colour,.85*weight),1.15);
      }
      if(k%10===0 && k<rows.length-2) {
        glow(g,...xy,7,colour,.45*weight);
        dot(g,...xy,1.6,alpha(colour,weight));
      }
      previous=xy;
    }
  }
}

function arrow(g,x,y,u,v,colour) {
  const n=Math.hypot(u-x,v-y);
  if(n<4)return;
  const a=(u-x)/n,b=(v-y)/n;
  const d=Math.min(6,.4*n);
  for(const [c,w] of [[ink,3.5],[colour,1.5]]) {
    line(g,x,y,u,v,c,w);
    for(const q of [-1,1]) line(g,u,v,u-d*(a-q*b*.48),v-d*(b+q*a*.48),c,w);
  }
}

function overlay(g,s,p,frame,info,webgl) {
  const {width:w,height:h,view}=info;
  const flat=view==='density', {project,scale:k}=frame;
  const tiny=h<168 || w<300, small=tiny || w<520 || h<265;
  const size=small?10:cap(Math.min(w/69,h/31),11,15);
  const padding=cap(w*.037,10,55);
  const top=cap(h*.06,11,46),bottom=h-top;
  const pts=frame.centres.map(frame.screen);
  const labels=[];
  if(!flat) trails(g,s,frame);
  const ids=[0,1,2].sort((a,b)=>frame.centres[a][2]-frame.centres[b][2]);
  const names=['A','B','C'];
  for(const i of ids) {
    const [x,y]=pts[i], colour=atom[i];
    if(!webgl || flat) {
      const r=cap(k*.115,3.4,16);
      glow(g,x,y,2.5*r,colour,.45);
      dot(g,x,y,r,ink);ring(g,x,y,r,colour,1.2);
      dot(g,x,y,.56*r,colour);
    }
    if(x<0||x>w||y<0||y>h)continue;
    if(!flat && (p.forces || !s.steps)) {
      const u=s.x[2*i],v=s.x[2*i+1];
      const arr=p.forces?s.f.force:s.v, scale=p.forces?4:3;
      arrow(g,x,y,...project(u+scale*arr[2*i],v+scale*arr[2*i+1]),colour);
    }
    const word=tiny?names[i]:names[i]+' · '+(i===2?p.isotope:'H');
    const width=(word.length*.63+.4)*size;
    const reach=cap(k*1.38,size*1.9,h*.235);
    const radius=cap(k*.19,4.8,26);
    let best=-Infinity, at;
    // Try several leader directions and avoid neighbouring cores, previous
    // labels and the two instrument readout lines.
    for(let j=0;j<16;j++) {
      const theta=j*Math.PI/8, dx=Math.cos(theta), dy=Math.sin(theta);
      const u=x+reach*dx,v=y+reach*dy;
      if(u<width/2+4 || u>w-width/2-4 || v<top+1.55*size || v>bottom-1.6*size)continue;
      if(labels.some(([a,b])=>Math.abs(u-a)<width+4&&Math.abs(v-b)<size*1.4)) continue;
      let score=(i===1?dy:-dy)*.82;
      for(let m=0;m<3;m++) if(m!==i) {
        const a=pts[m][0]-x,b=pts[m][1]-y,len=Math.max(1,Math.hypot(a,b));
        score-=1.4*(dx*a+dy*b)/len;
        if(Math.hypot(u-pts[m][0],v-pts[m][1])<radius+width/2) score-=12;
      }
      if(score>best) {best=score;at=[u,v,dx,dy];}
    }
    if(!at || best<-7) continue;
    const [u,v,dx,dy]=at;
    const stop=size*.82+Math.abs(dx)*width*.48;
    if(reach>radius+stop) {
      const coords=[x+radius*dx,y+radius*dy,u-stop*dx,v-stop*dy];
      line(g,...coords,alpha(ink,.80),2.25);
      line(g,...coords,alpha(colour,.88),.85);
    }
    label(g,word,u,v,colour,'center',size);
    labels.push(at);
  }
  const probe=s.orbit?s.plane:s.probe;
  if(probe?.plane)mark(g,...project(probe.x,probe.y),ICE);
  const status=s.orbit&&s.exit==='gap'?'Isolation · stop':verdict(s),time=s.time.toFixed(2)+' fs';
  const name=s.orbit&&webgl?(tiny?'Turns ':'Plane turns · ')+s.work:flat?(tiny?'Δρ · plane':'Δρ · molecular plane'):webgl?
    (tiny?'FCI '+s.solves:'FCI · '+s.solves+(s.solves===1?' solve':' solves')):'Ray peak · 2D';
  label(g,name,padding,top,ICE,'left',size);
  label(g,status&&w>380?status+'  ·  '+time:time,w-padding,top,s.exit?AQUA:ICE,'right',size);
  if(!flat && w>650 && !status) {
    const detail=p.forces?'Force vectors':!s.steps?'Launch velocities':s.orbit?
      (p.rule==='both'?'Force + energy':'Energy only'):p.frozen?'Frozen links · control':
      'Gap '+(s.f.gap*1000).toFixed(1)+' mEh';
    label(g,detail,w/2,top,MUTED,'center',size);
  }
  const bar=k>w*.30 ? .25 : k>w*.16 ? .5 : 1;
  const end=padding+k*bar;
  line(g,padding,bottom,end,bottom,MUTED,1);
  for(const x of [padding,end]) line(g,x,bottom-3,x,bottom+3,MUTED,1);
  label(g,bar+' a₀',end+6,bottom,MUTED,'left',size);

  const right=w-padding;
  if(s.orbit) {
    const legend=tiny?'K '+s.orbit.k.toFixed(2):'K '+s.orbit.k.toFixed(3)+'  ·  '+(s.refused?'held':s.orbit.steps+' turns');
    label(g,legend,right,bottom,s.refused?GOLD:AQUA,'right',size);
  } else if(flat) {
    label(g,tiny?'Gain':'Gain +',right-size*6.9,bottom,AQUA,'right',size);
    label(g,tiny?'Loss':'Loss −',right,bottom,GOLD,'right',size);
  } else if(w>=400) {
    const span=size*6.6;
    label(g,p.frozen?'K fixed':'K',right-span*3,bottom,MUTED,'right',size);
    for(let i=0;i<3;i++) {
      const r=right-(2-i)*span;
      const text=pairNames[i]+' '+s.K[i].toFixed(2);
      label(g,text,r,bottom,pairColors[i],'right',size);
    }
  } else {
    const key=status||(p.frozen?'K fixed':'Gap '+(s.f.gap*1000).toFixed(0)+' mEh');
    label(g,key,right,bottom,MUTED,'right',size);
  }
}

export function fieldRenderer(canvas,model,orbit) {
  const g=canvas.getContext('2d');
  const gpu=orbit?cloud(canvas,model):null;
  let cpu,pick;
  return {
    gl:gpu?.gl,
    draw(s,p,info) {
      begin(g,info);
      const frame=geometry(s.x,info);
      const active=gpu?.paint(g,frame,s.f.P,p.level,info);
      if(!active) {
        cpu??=software(model.terms);
        cpu(g,frame,s.f.P,p.level,info);
      }
      overlay(g,s,p,frame,info,active);
      pick=frame.pick;
    },
    pick:(x,y)=>pick?.(x,y)??null,
    destroy:()=>gpu?.destroy(),
  };
}
