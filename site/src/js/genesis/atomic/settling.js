// The picture is the same signed cut as the Cutaway instrument. The
// ordinate on the right is an independent reading of the uncompressed
// numerical state. Space observations by accepted update count here.
import {begin,alpha,AQUA,ICE,GOLD,PINK,MUTED,line,label,dot,glow,ring} from '../matter/art.js';
import {renderer as atom} from './volume.js';
import {sample,duration} from './fields.js';

export const target=1e-6;
const fit=(g,text,x,y,size,w,ink=ICE,align='left')=>
  label(g,text,x,y,ink,align,Math.min(size,w/(.62*text.length)));
const runName=run=>run.atom+' · '+(run.historical?'old operator':run.living?'adaptive':run.shared?'shared':'fixed');
const value=n=>n>=1e-2&&n<10?n.toPrecision(3):n.toExponential(2).replace('e-','e−');

export function checkpoint(s,p,view){
  if(view!=='settling')return {};
  const {run,frame,end}=sample(s,p);
  const intro={question:'When can we trust a cloud?',chapter:runName(run)+' · '+run.grid+'³'};
  const cut=run.frames.findIndex(f=>f.iteration===70);
  const matched=p.run==='Li24live';
  const time=Math.ceil(cut*(duration-14)/run.frames.length);
  const pause=matched&&cut>=0&&frame.iteration<70;
  if(end){
    if(run.historical)return {...intro,lead:'The first lithium run stopped after 70 updates. Its slope is still '+Math.round(frame.residual/target)+' times the target. Try the corrected run from Learn.'};
    if(frame.residual>=target)return {...intro,lead:'This run stopped before it met the target.'};
    if(matched)return {...intro,lead:'The slope is below the target after '+frame.iteration+' accepted updates. Compare this cloud with the one at 70. Can you see the difference?',label:'Look back at 70',seek:time};
    return {...intro,lead:'The slope has fallen below one millionth. This calculation passed its stopping test. Compare the energy across grid sizes in Measure.'};
  }
  return {...intro,lead:matched&&frame.iteration===70?
    'This is where the first version stopped. With the corrected operator the slope here is still '+Math.round(frame.residual/target)+' times the target.':
    'Look for the star on the curve. Each line down is a hundredfold drop in the slope. How soon does the cloud look settled?',
    label:pause?'Stop at 70':'See the last step',seek:pause?time:duration};
}

function drawGraph(g,run,current,x,y,w,h){
  const compact=h<210,f=Math.min(14,Math.max(9,Math.min(w/30,h/19)));
  const left=x+f*4.05,right=x+w-1.45*f;
  const top=y+f*(compact?2.8:3.8),bottom=y+h-f*(compact?2.45:3.5);
  const usable=right-left;
  const ticks=run.frames.at(-1).iteration>30?[0,35,70,105,140,175]:[0,5,10,15,20,25];
  const X=t=>left+usable*t/ticks.at(-1);
  const Y=v=>top+(1.1-Math.log10(Math.max(1e-8,v)))/9.1*(bottom-top);
  const past=run.frames.filter(t=>t.iteration<=current.iteration);
  const accent=run.historical?PINK:AQUA;
  const band=Y(target);
  g.fillStyle=alpha(AQUA,.06);g.fillRect(left,band,usable,bottom-band);
  const place=y+1.2*f;
  fit(g,'Slope remaining',x+f,place,f,w*.48,ICE);
  fit(g,value(current.residual),right,place,f*1.14,w*.4,accent,'right');
  const terms=['1','10⁻²','10⁻⁴','10⁻⁶','10⁻⁸'];
  for(let i=0;i<terms.length;i++){
    const v=Y(10**(-2*i)),goal=i===3;
    if(goal)g.setLineDash([3,4]);
    line(g,left,v,right,v,goal?GOLD:alpha(MUTED,.28),goal?1.3:1);
    g.setLineDash([]);
    label(g,terms[i],left-.52*f,v,goal?GOLD:MUTED,'right',f*.93);
  }
  if(!compact&&usable>175)label(g,'Target',left+4,band-.79*f,GOLD,'left',f*.85);
  for(const t of ticks){
    if(usable<200&&t>0&&![70,175,10,25].includes(t))continue;
    const old=t===70&&run.grid===24&&run.living;
    if(old)line(g,X(t),top,X(t),bottom,alpha(GOLD,.36));
    label(g,String(t),X(t),bottom+f*.9,old?GOLD:MUTED,'center',f*.87);
  }
  const footer=(compact?'Updates':'Accepted updates')+' · '+current.iteration;
  fit(g,footer,(left+right)/2,bottom+f*(compact?2:2.47),.91*f,usable,MUTED,'center');
  g.save();
  g.beginPath();
  for(const [j,row] of past.entries()){
    const a=X(row.iteration),b=Y(row.residual);
    if(j)g.lineTo(a,b);else g.moveTo(a,b);
  }
  g.shadowBlur=8;g.shadowColor=alpha(accent,.61);
  g.strokeStyle=accent;g.lineWidth=1.45;g.lineJoin='round';g.stroke();
  g.restore();
  for(const row of past)dot(g,X(row.iteration),Y(row.residual),1.85,accent);
  const u=X(current.iteration),v=Y(current.residual);
  glow(g,u,v,f*1.8,accent,.5);ring(g,u,v,f*.5,accent,1.4);dot(g,u,v,2.6,ICE);
  line(g,u-.9*f,v,u+.9*f,v,ICE);line(g,u,v-.9*f,u,v+.9*f,ICE);
}

export function settling(canvas){
  const g=canvas.getContext('2d',{alpha:false});
  const cut=document.createElement('canvas'),source=atom(cut);
  return {
    destroy:()=>source.destroy?.(),
    draw(s,p,info){
      const {width:w,height:h}=info,{frame,run}=sample(s,p);
      begin(g,info);
      const stack=w<1.13*h,show=stack?h>=257:w>=420;
      const a=show?(stack?w:Math.min(w*.47,h*1.07)):0;
      const b=show?(stack?Math.min(h*.49,w*.87):h):0;
      const tw=stack?w:w-a,th=stack?h-b:h;
      if(show){
        source.draw(s,p,{...info,width:a,height:b,view:'cut',zoom:1.04,yaw:.22,pitch:-.09});
        g.drawImage(cut,0,0,a,b);
        if(stack)line(g,8,b,w-8,b,alpha(MUTED,.24));
        else line(g,a,10,a,h-10,alpha(MUTED,.2));
      }
      drawGraph(g,run,frame,stack?0:a,stack?b:0,tw,th);
    }
  };
}
