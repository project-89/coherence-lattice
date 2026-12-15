import {AQUA,GOLD,ICE,MUTED,PINK,SKY,alpha,begin,dot,glow,label,line} from '../matter/art.js';
import {cap} from '../matter/physics.js';
import {LIMIT} from '../molecule/motion.js';
import {tolerance} from './plane.js';

// One point per displayed tick. The tallies include every inner nuclear step.
export function auditPlot(canvas){
  const g=canvas.getContext('2d');
  let pick;
  return {
    pick:x=>pick?.(x)??null,
    draw(s,p,info){
      const {width:w,height:h}=info;
      begin(g,info);
      const small=w<490||h<235,tiny=w<335||h<180;
      const pad=cap(w*.034,12,56),size=cap(Math.min(w/50,h/28),10,14);
      const top=cap(h*.085,15,38),left=pad+size*2.6,right=w-pad;
      const a=top+size*1.65,b=h*(tiny?.73:.614);
      const h0=h*.754,h1=h-top;
      const rows=s.history,sample=rows[s.reading]||rows.at(-1);
      const tMax=Math.min(LIMIT,Math.max(6,Math.ceil((info.extent?.time??s.time)/6)*6));
      const x=r=>left+(right-left)*r.time/tMax;
      pick=u=>({x:cap((u*w-left)/(right-left))*tMax/LIMIT,y:.5});
      const unit=tolerance[p.grade];
      const y=e=>b-(b-a)*cap((Math.log10(Math.max(e/unit,1e-7))+7)/14);
      const high=Math.max(12,Math.ceil((info.extent?.turns??Math.max(...rows.map(r=>r.corrections)))/6)*6);
      const y2=e=>h1-(h1-h0)*e/high;
      function curve(select,toY,ink){
        g.beginPath();
        for(const r of rows)g.lineTo(x(r),toY(select(r)));
        g.lineWidth=1.6;g.strokeStyle=ink;g.stroke();
        const u=x(sample),v=toY(select(sample));
        glow(g,u,v,13,ink,.55);dot(g,u,v,3,ink);
      }
      const marker=x(sample);
      g.fillStyle=alpha(PINK,.053);
      g.fillRect(left,a,right-left,y(unit)-a);
      for(const exp of [-6,-3,0,3,6]){
        if(tiny&&Math.abs(exp)===3)continue;
        const v=y(unit*10**exp);
        line(g,left,v,right,v,exp?alpha(MUTED,.21):PINK,exp?1:1.2);
        label(g,exp?'1e'+exp:'1×',left-6,v,exp?MUTED:PINK,'right',size-1);
      }
      const gap=tiny?2:small?3:6;
      for(let i=0;i<=gap;i++){
        const u=left+(right-left)*i/gap;
        line(g,u,a,u,tiny?b:h1,alpha(MUTED,.14));
        label(g,(i*tMax/gap).toFixed(0)+(i===gap?' fs':''),u,tiny?h-top:b+size*1.23,
          MUTED,i===gap?'right':'center',size);
      }
      label(g,small?'Limit':'Force tolerance',right-4,y(unit)-size*.85,PINK,'right',size);
      label(g,tiny?'Bound':small?'Force bound':'Force bound ÷ tolerance',pad,top,AQUA,'left',size);
      if(p.audit&&s.checks)label(g,tiny?'Error':small?'Force error':'Actual error ÷ tolerance',w/2,top,GOLD,'center',size);
      label(g,sample.time.toFixed(2)+' fs',right,top,ICE,'right',size);
      if(!s.checks){
        label(g,'No accepted force',w/2,b-size*1.6,ICE,'center',size);
        return;
      }
      line(g,marker,a,marker,tiny?b:h1,alpha(ICE,.34));
      curve(r=>r.bound,y,AQUA);
      if(p.audit)curve(r=>r.error,y,GOLD);
      if(tiny)return;
      line(g,left,h1,right,h1,alpha(MUTED,.32));
      label(g,'0',left-6,h1,MUTED,'right',size);
      label(g,high+'',left-6,h0,MUTED,'right',size);
      for(const r of rows){
        line(g,x(r),h1,x(r),y2(r.corrections),alpha(SKY,.27),1.5);
      }
      curve(r=>r.corrections,y2,SKY);
      const work=small?sample.corrections+' turns':
        'Turns at this geometry · '+sample.corrections+'    Total · '+sample.work.toLocaleString('en-US');
      label(g,work,right,h0-size*.1,ICE,'right',size);
    }
  };
}
