import {AQUA,GOLD,ICE,PINK,MUTED,alpha,begin,dot,glow,ring,line,label} from '../matter/art.js';
import {evidence} from './model.js';

const names=['Shared','Fixed','Separate','No area','No area · fixed'];
const configs=['Living_Skyrme','Frozen_Skyrme','IndepLiving_Skyrme','Living_2D','Frozen_2D'];
const records=[[16,'PBC',5],[16,'OBC',3],[24,'PBC',3],[24,'OBC',3]].flatMap(([n,b,count])=>
  configs.slice(0,count).map((c,i)=>({id:'L'+n+'_'+b+'_'+c,label:n+' '+(b==='PBC'?'loop':'open')+' · '+names[i]})));
const fit=(g,text,x,y,size,width,align='center',c=MUTED)=>
  label(g,text,x,y,c,align,Math.min(size,width/(.62*text.length)));
const sign=x=>x>0?'+'+x:x===0?'0':'−'+(-x);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
// A desktop archive has individual lights as well as addressable row and
// column controls. A small screen never requires a six-pixel tap.
export function addresses(s,p,view){
  if(view==='resolution')return [
    {label:'Starting field',value:s.studyIndex??(p.start==='new'?2:+p.start),
      options:evidence.fixtures.map(t=>(t.ramp?'Ramp ':'Direct ')+t.seed_idx)}
  ];
  return [
    {label:'Size, boundary and link rule',value:s.archiveRow??0,options:records.map(r=>r.label)},
    {label:'Archived seed',value:s.archiveCol??0,options:Array.from({length:32},(_,i)=>'Seed '+i)}
  ];
}
export function evidenceLine(s){
  const {id,label}=records[s.archiveRow??0];
  const row=evidence.outcomes[id][s.archiveCol??0];
  const read=key=>row[evidence.outcomeColumns.indexOf(key)];
  return label+' · seed '+read('seed_idx')+'. '+(read('persistent_B1')?'A unit core persisted.':'No passing unit core.')+
    ' '+read('n_vortex_segs')+' vortex segments.'+(read('B_int')==null?' No periodic degree here.':' Net winding '+sign(read('B_int'))+'.');
}
function groups(g,s,w,h){
  const n=s.archiveRow??0,sel=s.archiveCol??0;
  const pad=Math.min(.035*w,39);
  const f=clamp(Math.min(w/42,h/29),9,16),y=h>260?3.6*f:2*f;
  const rows=(h-y-1.4*f)/14;
  const narrow=w<630;
  const title=narrow?.28*w:Math.min(f*17,w*.32);
  const x=pad+title,gap=(w-x-pad-2.2*f)/32;
  const ink=Math.min(gap*.34,rows*.28);
  const z=Math.min(rows*.7,f);
  if(h>260)fit(g,'ARCHIVE   /   PERSISTENT UNIT CORES',pad,f*1.25,f,w-2*pad,'left',ICE);
  fit(g,'Box and links',pad,y-.83*f,z,title,'left',MUTED);
  fit(g,w<390?'32 starts':'Each light is one of 32 starts',x+16*gap,y-.83*f,z,30*gap);
  fit(g,'Yes',w-pad,y-.83*f,z,f*2.5,'right');
  records.forEach(({id,label},i)=>{
    const yy=y+(i+.5)*rows;
    const name=narrow?label.replace(' · ',' ').replace(' · fixed',' F').replace('Separate','Split'):label;
    if(i===n){
      g.fillStyle=alpha(AQUA,.075);g.fillRect(pad/2,yy-.48*rows,w-pad,rows*.96);
    }
    if([5,8,11].includes(i))line(g,pad,y+rows*i,w-pad,y+rows*i,alpha(MUTED,.23));
    fit(g,name,pad,yy,z,title-.4*f,'left',i===n?ICE:MUTED);
    let total=0;
    const at=evidence.outcomeColumns.indexOf('persistent_B1');
    for(const [j,row] of evidence.outcomes[id].entries()){
      const xx=x+(j+.5)*gap;
      if(row[at]){
        total++;
        glow(g,xx,yy,ink*2,AQUA,.57);
        dot(g,xx,yy,ink,AQUA);dot(g,xx-.14*ink,yy-.18*ink,ink*.5,ICE);
      }else ring(g,xx,yy,ink*.71,alpha(MUTED,.55),Math.min(1.4,ink*.5));
      if(i===n&&j===sel)ring(g,xx,yy,ink*1.6,GOLD,1.5);
    }
    fit(g,String(total),w-pad,yy,z,2*f,'right',total?AQUA:MUTED);
  });
  return (a,b)=>a>=pad/2&&a<w-pad/2&&b>=y&&b<y+14*rows?
    {x:(clamp(Math.floor((a-x)/gap),0,31)+.5)/32,y:(Math.floor((b-y)/rows)+.5)/14}:null;
}

export function timeLine(s,p,refine) {
  const i=s.studyIndex??(p.start==='new'?2:+p.start),r=refine.fixtures[i];
  return (r.ramp?'After cooling ':'Direct ')+r.seed_idx+' · '+r.runs.map(t=>sign(t.end.B_int)).join(' → ')+
    ' net spin winding as we halve the step. Tap another row or rerun this one.';
}
function steps(g,s,p,w,h,refine){
  const at=s.studyIndex??(p.start==='new'?2:+p.start);
  const pad=Math.min(w*.045,48);
  const f=clamp(Math.min(w/37,h/26),9,15);
  const labelSpace=w<400?.29*w:Math.min(w*.27,13*f);
  const x=pad+labelSpace,y=h>245?3.85*f:2.3*f,footer=h>245?2.75*f:1.5*f;
  const row=(h-y-footer)/11,col=(w-pad-x)/5;
  if(h>245)fit(g,'NATIVE REPLAY   /   FINAL WINDING',pad,1.2*f,f,w-2*pad,'left',ICE);
  fit(g,'Initial field',pad,y-.8*f,f,labelSpace,'left');
  for(let j=0;j<5;j++)fit(g,['Step','½','¼','⅛','¹⁄₁₆'][j],x+(j+.5)*col,y-.8*f,f,.86*col);
  const r=.375*Math.min(row,col);
  for(const [i,trial] of refine.fixtures.entries()){
    const v=y+(i+.5)*row;
    if(i===at){
      g.fillStyle=alpha(GOLD,.075);
      g.fillRect(.5*pad,v-row*.5,w-pad,row);
    }
    fit(g,(trial.ramp?'Ramp ':'Direct ')+trial.seed_idx,pad,v,Math.min(.69*row,f),labelSpace,'left',at===i?ICE:MUTED);
    if(i===8)line(g,pad,y+row*i,w-pad,y+row*i,alpha(MUTED,.25));
    const runs=trial.runs;
    for(const [j,run] of runs.entries()){
      const h=x+(j+.5)*col,n=run.end.B_int,ink=n>0?GOLD:n===0?MUTED:AQUA;
      if(j)line(g,h-col+.53*r,v,h-.53*r,v,alpha(MUTED,.21));
      dot(g,h,v,r,alpha(ink,.12));
      if(run.persistent_B1)ring(g,h,v,r,alpha(ink,.82),1);
      fit(g,sign(n),h,v,Math.min(.94*r,1.12*f),r*1.55,'center',ink);
    }
  }
  fit(g,'Ring = unit core persisted     Blank = untested',w/2,h-footer/2,f,w-2*pad);
  return (a,b)=>a>=0&&a<=w&&b>=y&&b<y+row*11?{x:.5,y:(Math.floor((b-y)/row)+.5)/11}:null;
}

export function archivePlot(canvas){
  const g=canvas.getContext('2d');
  let pick;
  return {
    draw(s,p,info){
      begin(g,info);
      const isTime=info.view==='resolution';
      const {width:w,height:h}=info;
      pick=isTime?steps(g,s,p,w,h,evidence.refinements):groups(g,s,w,h);
    },
    pick(x,y,info){return pick?.(x*info.width,y*info.height);}
  };
}
