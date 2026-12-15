import {shader} from '../gl.js';
import {alpha,AQUA,begin,dot,GOLD,ICE,label,line,mark,MUTED,ring,surface,TAU} from '../matter/art.js';
import {cap} from '../matter/physics.js';
import {fieldSampler,interpolate,probeRay,RAY_RADIUS,viewOf} from './volume-field.js';
import {volumeShader} from './volume-light.js';

const colours=[GOLD,ICE,AQUA];

// Canvas fallback shows the peak local density along each orthographic ray.
// It shares the orbit, magnification and probe convention of the 3D view.
function software() {
  const pane=surface(1,1), ctx=pane.getContext('2d');
  let image;
  return (g,s,view,grid,level,playing)=>{
    const {w,h,axis,k,cx,cy}=view;
    const ratio=Math.min(1,Math.sqrt((playing?32000:135000)/(w*h)));
    const W=Math.max(1,Math.round(w*ratio)), H=Math.max(1,Math.round(h*ratio));
    if(!image || W!==pane.width || H!==pane.height) {
      pane.width=W;pane.height=H;
      image=ctx.createImageData(W,H);
    }
    const {data}=image;
    const dt=playing ? .23 : .11;
    for(let j=0;j<H;j++) for(let i=0;i<W;i++) {
      const x=((i+.5)*w/W-cx)/k, y=(cy-(j+.5)*h/H)/k;
      const p=x*x+y*y, z0=x*axis[0]+y*axis[1];
      let v=0, lo=10, hi=-10;
      for(const a of s.x) {
        const rr=RAY_RADIUS**2-(x-axis[0]*a)**2-(y-axis[1]*a)**2;
        if(rr<0) continue;
        const len=Math.sqrt(rr);
        lo=Math.min(lo,axis[2]*a-len);
        hi=Math.max(hi,axis[2]*a+len);
      }
      for(let t=lo;t<=hi;t+=dt) {
        const z=z0+axis[2]*t, r=Math.sqrt(Math.max(0,p+t*t-z*z));
        v=Math.max(v,interpolate(grid,z,r));
      }
      const q=Math.log1p(300*Math.max(0,v-.00065))/Math.log(151);
      const edge=cap(1-Math.abs(v/level-1)*Math.min(12,k*ratio*.36));
      const offset=(j*W+i)*4;
      data[offset]=4+245*q**4+135*edge;
      data[offset+1]=11+233*q**1.35+120*edge;
      data[offset+2]=20+200*Math.sin(q*2.45)+95*edge;
      data[offset+3]=255;
    }
    ctx.putImageData(image,0,0);
    g.drawImage(pane,0,0,w,h);
    for(const i of axis[2]>0?[0,1,2]:[2,1,0]) {
      const u=cx+k*s.x[i]*axis[0], v=cy-k*s.x[i]*axis[1];
      dot(g,u,v,.125*k,'#061323');
      ring(g,u,v,.125*k,colours[i],1.2);
      dot(g,u,v,.075*k,colours[i]);
    }
  };
}

function drawLabels(g,s,p,view,local,webgl) {
  const {w,h,k,axis:[a,b,c],cx,cy}=view;
  const small=w<480||h<225, font=small?10:cap(w/75,11,14);
  const left=Math.max(12,w*.042), top=Math.max(12,h*.055), right=w-left;
  const bottom=h-top;
  const display=webgl?'Interpolated ρ · 3D':w<240?'Peak ρ · 2D':'Interpolated ρ · 2D peak';
  const state=s.exit==='return'?'Rebound':s.exit==='exchange'?'Exchange':s.exit?'Unresolved':'';
  const time=s.time.toFixed(2)+' fs';
  const q=s.probe?.kind==='volume'?s.probe:null;
  const active=q?local.sample(q.z,q.r):p.shell;
  const name=q?'Probe':'Shell';
  const offset=Math.min(k*1.65,h*.29);
  const projected=Math.hypot(a,b);
  // Leader lines point to the projected nucleus centres. Omit a label
  // rather than assigning the wrong identity to an end-on overlap.
  if(projected*k>font*1.95 && h>=170) {
    const nx=-b/projected, ny=-a/projected;
    for(let i=0;i<3;i++) {
      const x=cx+k*a*s.x[i], y=cy-k*b*s.x[i], direction=i===1?-1:1;
      const u=x+direction*nx*offset, v=y+direction*ny*offset;
      if(u<12 || u>w-12 || v<top+font*1.6 || v>bottom-font*1.6) continue;
      if(x<0 || x>w || y<0 || y>h) continue;
      const dx=direction*nx,dy=direction*ny;
      const radius=Math.max(4,k*.16);
      line(g,x+dx*radius,y+dy*radius,u-dx*font,v-dy*font,alpha('#020918',.8),1.7);
      line(g,x+dx*radius,y+dy*radius,u-dx*font,v-dy*font,alpha(colours[i],.85),.8);
      label(g,i===2?p.isotope:'H',u,v,colours[i],'center',font+2);
    }
  }
  if(q) {
    const x=cx+k*a*q.z, y=cy-k*b*q.z;
    const major=q.r*k, minor=major*Math.abs(c);
    if(major<4) mark(g,x,y,GOLD);
    else {
      g.beginPath();
      g.ellipse(x,y,major,minor,Math.atan2(a,b),0,TAU);
      g.strokeStyle=alpha('#020918',.78);g.lineWidth=2.8;g.stroke();
      g.strokeStyle=GOLD;g.lineWidth=1.2;g.stroke();
    }
  }
  label(g,display,left,top,MUTED,'left',font);
  label(g,state && w>365?state+' · '+time:time,right,top,ICE,'right',font);
  const span=k>w*.46 ? .10 : k>w*.19 ? .25 : k>w*.10 ? .5 : 1;
  const end=left+k*span;
  line(g,left,bottom,end,bottom,MUTED,1);
  for(const x of [left,end]) line(g,x,bottom-3,x,bottom+3,MUTED,1);
  label(g,span+' a₀',end+6,bottom,MUTED,'left',font);
  label(g,(w<270?'ρ':name)+' '+active.toFixed(q?4:3)+' e/a₀³',right,bottom,q?GOLD:AQUA,'right',font);
}

export function volumeRenderer(canvas,density) {
  const g=canvas.getContext('2d'), pane=surface(1,1);
  const fast=fieldSampler(density,20), detailed=fieldSampler(density,36);
  let gpu,cpu,pick,cache;
  try {
    gpu=shader(pane,volumeShader,()=>null);
  } catch(e) {
    console.warn('Molecular volume shader unavailable. Using peak density.',e.message);
  }
  const refresh=()=>{
    cache=null;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
  };
  pane.addEventListener('webglcontextrestored',refresh);
  return {
    gl:gpu?.gl,
    draw(s,p,info) {
      begin(g,info);
      const {dpr=1,playing=false}=info;
      const camera=viewOf(s.x,info);
      const {axis,focus,k,w,h}=camera;
      const cellPhone=w<520;
      const limit=playing?(cellPhone?105000:245000):(cellPhone?310000:1000000);
      const ratio=Math.min(dpr,Math.sqrt(limit/(w*h)));
      const data=(playing?fast:detailed)(s.x);
      const webgl=gpu && !gpu.gl.isContextLost();
      if(webgl) {
        const key=[...s.x,...axis,focus,k,w,h,ratio,playing,p.shell].join();
        if(key!==cache) {
          gpu.paint({...info,dpr:ratio},{nuclei:s.x,axis,focus,unit:k,
            level:p.shell,stride:playing ? (cellPhone ? .15 : .125) : .078},[data]);
          cache=key;
        }
        g.drawImage(pane,0,0,w,h);
      } else {
        cpu??=software();
        cpu(g,s,camera,data,p.shell,playing);
      }
      const local=density.section(s.x);
      drawLabels(g,s,p,camera,local,webgl);
      pick=(x,y)=>probeRay(local,camera,x,y);
    },
    pick:(x,y)=>pick?.(x,y)??null,
    destroy() {
      pane.removeEventListener('webglcontextrestored',refresh);
      gpu?.destroy();
    },
  };
}
