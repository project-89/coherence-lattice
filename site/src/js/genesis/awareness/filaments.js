import {pixels} from '../gl.js';
import {TAU,N} from '../mind/garden.js';

const blue='#6bd8f6',pink='#edb7fb',gold='#fac778',muted='#91afbf';
const ray=a=>[Math.sin(a),-Math.cos(a)];
const index=(x,y,w,h)=>Math.floor(N*(1+(Math.atan2((x-.5)*w,(.5-y)*h)/TAU)+.5/N))%N;

// Radius within a petal records time. The neighbouring curves show the
// difference from the matched counterfactual at the same instant.
export function filaments(canvas,pair) {
  const ctx=canvas.getContext('2d',{alpha:false});
  function label(str,x,y,ink=muted,align='center',width=200){
    ctx.fillStyle=ink;ctx.textAlign=align;ctx.textBaseline='middle';
    ctx.fillText(str,x,y,width);
  }
  function radial(x,y,r,ink,opacity) {
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,ink+opacity);gradient.addColorStop(1,ink+'00');
    ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function dot(x,y,r,ink){
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  }
  function arc(r,start,end,color,l=1){
    ctx.strokeStyle=color;ctx.lineWidth=l;
    ctx.beginPath();ctx.arc(0,0,r,start,end);ctx.stroke();
  }
  function heat(s,w,h,scale) {
    const n=s.history.length;
    const dx=(w-38)/N,dy=(h-68)/Math.max(1,n);
    for(let j=0;j<n;j++){
      const row=s.history[j];
      for(let i=0;i<N;i++){
        const a=row.live[i],z=Math.tanh(scale*Math.abs(a));
        ctx.fillStyle=`hsl(${a>0?35:192} 76% ${6+67*z}%)`;
        ctx.fillRect(19+i*dx,32+j*dy,dx-.55,dy+.2);
      }
    }
    label('Light →',19,14,muted,'left');
    label('Time ↓',w-19,14,muted,'right');
    for(let i=0;i<N;i++)if(i%4===0||i===s.site||i===s.other)
      label(String(i+1),19+(i+.5)*dx,h-23,i===s.site?gold:i===s.other?blue:muted,'center',dx);
  }
  return {
    pick(x,y,info){return {x:info.view==='history'?x:(index(x,y,info.width,info.height)+.5)/N,y:.5};},
    draw(s,p,info) {
      const {width:w,height:h,view}=info,scale=pixels(canvas,info);
      ctx.setTransform(scale,0,0,scale,0,0);
      ctx.fillStyle='#040b14';ctx.fillRect(0,0,w,h);
      ctx.font='11px "IBM Plex Mono",monospace';
      const gain=pair?400:58;
      if(view==='history'){heat(s,w,h,gain);return;}
      const cut=view==='cut', samples=s.history, n=samples.length;
      const ring=s.arms[pair?5:cut?2:0], r=Math.min(.45*w,.432*h);
      const signal=cut?s.cut:s.signal;
      ctx.translate(w/2,h/2);
      radial(0,0,r*1.32,'#2d5983','56');
      radial(0,0,r*.65,'#663f89','62');
      for(let k=1;k<=5;k++)arc((.15+k*.157)*r,0,TAU,'#7c98b327',.8);
      ctx.globalCompositeOperation='lighter';
      for(let i=0;i<N;i++){
        const a=i*TAU/N,phase=ring.theta[i],value=signal[i],z=Math.tanh(Math.abs(value)*gain);
        const colour=value>0?gold:blue, [x,y]=ray(a);
        const flagged=i===s.site||i===s.other;
        const hinge=s.breaks?.includes(i);
        const ink=flagged?(i===s.other?blue:gold):z>.1?colour:pink;
        const radius=.9*r;
        const strength=Math.max(.03,ring.ring[i]);
        if(!cut||!hinge)arc(radius,a-Math.PI/2+.013,a+TAU/N-Math.PI/2-.013,hinge?'#ffae7a':'#77b8e579',.68+1.5*strength);
        if(hinge) {
          const phi=a+Math.PI/N,[sx,sy]=ray(phi);
          ctx.strokeStyle='#ffae7a';ctx.lineWidth=1.6;
          ctx.beginPath();ctx.moveTo(sx*r*.84,sy*r*.84);ctx.lineTo(sx*r*.98,sy*r*.98);ctx.stroke();
        }
        const ax=radius*x,ay=radius*y;
        radial(ax,ay,r*(.046+.135*z),ink,'8f');dot(ax,ay,flagged?3.85:2.15,ink);
        dot(ax,ay,1.3,'#f7fbff');
        // The endpoint advances with the local angle. A signed discrepancy
        // displaces the trail. Only the display gain is nonlinear.
        for(let strand=-2;strand<=2;strand++){
          let level=0;
          ctx.beginPath();
          for(let k=0;k<=72;k++){
            const t=k/72;
            const d=n>1?samples[Math.round((1-t)*(n-1))][cut?'cut':'live'][i]:value;
            const m=Math.tanh(gain*d);
            level+=Math.abs(m);
            const radial=r*(.9-.76*t+.085*m*Math.sin(t*Math.PI));
            const sway=t*(.23*Math.sin(phase+t*4)+.4*m)+t*.65*Math.sin(phase);
            const angle=a+sway+Math.sin(Math.PI*t)*strand*.022;
            ctx.lineTo(Math.sin(angle)*radial,-Math.cos(angle)*radial);
          }
          ctx.globalAlpha=.053+.17/(1+Math.abs(strand))+.24*Math.min(.88,level/40);
          ctx.strokeStyle=strand===0?ink:colour;ctx.lineWidth=strand===0?1.45:.63;ctx.stroke();
        }
        ctx.globalAlpha=1;
        const phi=a+phase,[vx,vy]=ray(phi);
        const reach=.033*r;
        ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax+vx*reach,ay+vy*reach);ctx.stroke();
        if(flagged)label(pair?(i===s.site?'A':'B'):'●',1.027*r*x,1.027*r*y,ink);
        dot((.73-.14*z)*r*x,(.73-.14*z)*r*y,.8+z*2.4,ink);
      }
      ctx.globalCompositeOperation='source-over';
      const text=pair?(cut?'Raw ordering':'Interaction'):(cut?'Cut':'Intact');
      label(text,0,h/2-11,'#bad5e8');
      if(w>h*1.45) {
        const l=-w/2+Math.min(w*.09,88);
        label(pair?'FIRST LIGHT':'TOUCH',l,-34,gold,'left');
        label('No. '+(s.site+1),l,-16,'#ced9df','left');
        label(pair?'SECOND LIGHT':'TICKS SINCE',l,17,blue,'left');
        label(pair?'No. '+(s.other+1):String(s.age),l,35,'#ced9df','left');
      }
    }
  };
}
