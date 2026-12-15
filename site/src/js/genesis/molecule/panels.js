import {AQUA,ICE,GOLD,MUTED,SKY,alpha,begin,dot,glow,graph,label,line,pairedGraphs,ring} from '../matter/art.js';
import {cap,nearest} from '../matter/physics.js';
import {pairColors,pairNames} from './render.js';

function traces(g,s,p,{width:w,height:h,view}) {
  const links=view==='links';
  const tiny=w<365, compact=w<555 || h<235;
  const {top,low,header}=pairedGraphs(w,h,true);
  const rows=s.history;
  const index=s.probe?.kind==='history'?s.probe.index:rows.length-1;
  const current=rows[index];
  const times=rows.map(r=>r.time);
  const series=(fn,colour,dashed=false)=>{
    const values=rows.map(fn);
    if(rows.length===1) values.push(null);
    return {values,colour,dashed,points:false};
  };
  if(times.length===1) times.push(.12);
  const axis={axis:'fs',left:'0',right:times.at(-1).toFixed(2)};
  const key=links?pairNames:compact?['V','T','E']:['Potential','Motion','Total'];
  const colours=links?pairColors:[AQUA,GOLD,ICE];
  if(header) {
    const left=top.x;
    const reach=cap((w-left*2)*.54,83,244);
    for(let i=0;i<3;i++)label(g,key[i],left+i*reach/3,top.y*.31,colours[i],'left',compact?10:12);
    const readout=s.exit==='gap'?'Gap stop':current.time.toFixed(2)+' fs';
    label(g,readout,w-left,top.y*.31,s.exit==='gap'?GOLD:ICE,'right',compact?10:12);
  }
  if(links) {
    const trace=field=>colours.map((c,i)=>series(r=>r[field][i],c));
    const value=f=>tiny?'':current[f].map(n=>n.toFixed(2)).join('  ');
    graph(g,top,times,[...trace('c'),{values:times.map(()=>2/3),colour:MUTED,dashed:true}],index,
      {title:header?'Alignment · c':'AB · AC · BC   c',value:value('c'),lo:0,hi:1,axis:false});
    graph(g,low,times,trace('K'),index,{...axis,title:p.frozen?'K · frozen':'Living K',
      value:value('K'),lo:0,hi:2.5});
  } else {
    const lines=[series(r=>r.V,AQUA),series(r=>r.T,GOLD),series(r=>r.T+r.V,ICE,true)];
    graph(g,top,times,lines,index,{title:tiny?'V · T · E':'Energy · kcal/mol',
      value:(current.T+current.V).toFixed(3),axis:false});
    graph(g,low,times,[series(r=>r.drift*1000,SKY)],index,{...axis,
      title:tiny?'Drift':'Peak |ΔE| · cal/mol',value:(current.drift*1000).toFixed(4)+(tiny?'':' cal/mol'),
      lo:0,hi:Math.max(.001,1.2*s.drift*1000)});
  }
  if(rows.length===1 && low.h>58 && w>410) {
    const point=r=>r.map(v=>v.toFixed(3)).join('   ·   ');
    const starting=links?point(current.c):point([current.V,current.T,current.V+current.T]);
    label(g,'Initial values   '+starting,w/2,top.y+top.h*.48,ICE,'center',compact?10:13);
    label(g,'Play to trace the encounter',w/2,low.y+low.h*.48,MUTED,'center',compact?10:13);
  }
  return (u,v)=>{
    if(u*w<top.x || u*w>top.x+top.w || v*h<top.y-4 || v*h>low.y+low.h+4)return null;
    const i=nearest(times,(u*w-top.x)/top.w*times.at(-1));
    return {x:rows.length===1?0:i/(rows.length-1),y:0};
  };
}

function levels(g,s,{width:w,height:h}) {
  const stack=h>335 && w<580, small=w<495 || h<200;
  const font=small?10:cap(Math.min(w/68,h/32),11,15);
  const labelTop=font*1.42, margin=cap(w*.044,11,76);
  const fields=stack?w-2*margin:w*.50-margin;
  const height=stack?h*.49:h;
  const x=margin, y=font*3.1, bottom=height-2.65*font;
  const bar=fields/9;
  const root=i=>x+bar*(i+.5);
  const selected=s.probe?.kind==='root'?s.probe.index:1;
  const roots=s.f.levels.map(e=>1000*(e-s.f.levels[0]));
  const range=Math.max(...roots);
  const scale=energy=>bottom-(bottom-y)*energy/range;
  const selectedText=roots[selected].toFixed(1)+' mEh';
  const title=fields>font*23?'Electronic roots':'Roots';
  label(g,title,x,labelTop,MUTED,'left',font);
  label(g,selectedText,x+fields,labelTop,ICE,'right',font);
  for(let i=0;i<=4;i++) {
    const a=scale(range*i*.25);
    line(g,x,a,x+fields,a,alpha(SKY,.18));
  }
  for(const [i,e] of roots.entries()) {
    const px=root(i),py=scale(e);
    const c=i===selected?GOLD:i===0?AQUA:SKY;
    const gradient=g.createLinearGradient(0,py-1,0,bottom+1);
    gradient.addColorStop(0,alpha(c,.57));gradient.addColorStop(1,alpha(c,.04));
    g.fillStyle=gradient;
    g.fillRect(px-.32*bar,py,bar*.64,bottom-py);
    line(g,px-.32*bar,py,px+.32*bar,py,c,1.7);
    glow(g,px,py,bar*.63,c,.42);
    if(i===selected) {
      dot(g,px,py,3.1,ICE);
      ring(g,px,py,5.3,GOLD,1);
    }
    label(g,String(i+1),px,bottom+font*1.24,c,'center',font);
  }
  const top=stack?height:0;
  const blockHeight=h-top;
  const area=stack?w:(w*.46);
  const centre=stack?w/2:w*.76;
  const side=Math.min(area*.79,blockHeight-6.5*font);
  const cell=side/3;
  const ax=centre-side/2+font*.45, ay=top+3.98*font;
  const matrix=s.probe?.kind==='matrix'?s.probe.index:0;
  const value=s.f.P[matrix];
  const cij='ABC'[Math.floor(matrix/3)]+'ABC'[matrix%3];
  const text=area/font>22?'Density · P':'P';
  label(g,text,centre-area*.41,top+labelTop,MUTED,'left',font);
  label(g,cij+' '+value.toFixed(3),centre+area*.41,top+labelTop,ICE,'right',font);
  for(let i=0;i<3;i++) {
    label(g,'ABC'[i],ax+(i+.5)*cell,ay-font*.79,MUTED,'center',font);
    label(g,'ABC'[i],ax-font*.87,ay+(i+.5)*cell,MUTED,'center',font);
  }
  for(let j=0;j<9;j++) {
    const i=j%3,k=Math.floor(j/3);
    const X=ax+i*cell,Y=ay+k*cell;
    const p=s.f.P[j],colour=p<0?GOLD:AQUA;
    g.fillStyle=alpha(colour,.055+Math.min(.49,.43*Math.abs(p)));
    g.fillRect(X,Y,cell-1.25,cell-1.25);
    if(j===matrix) {
      g.strokeStyle=ICE;g.lineWidth=1.25;
      g.strokeRect(X,Y,cell-1.25,cell-1.25);
    }
    if(cell>=28)label(g,p.toFixed(cell<38?1:2),X+cell*.5,Y+cell*.5,ICE,'center',Math.min(cell/3.55,font));
    else dot(g,X+cell*.5,Y+cell*.5,cap(1+Math.abs(p)*2,1,4),colour);
  }
  const info=area<font*18?'N  '+s.f.count.toFixed(3):'Tr(P S)  '+s.f.count.toFixed(6);
  const stop=s.exit==='gap'?(area<font*18?'Gap stop':'Gap stop · '+(1000*s.tried.gap).toFixed(2)+' mEh'):'';
  label(g,s.exit==='gap'?stop:info,centre,h-font*1.10,s.exit==='gap'?GOLD:AQUA,'center',font);
  return (u,v)=>{
    const X=u*w,Y=v*h;
    if(X>=x&&X<x+fields&&Y>=y-font*.62&&Y<=bottom+font*1.8)
      return {x:Math.floor((X-x)/bar)/8,y:0};
    if(X>=ax&&X<ax+side&&Y>=ay&&Y<ay+side)
      return {x:(3*Math.floor((Y-ay)/cell)+Math.floor((X-ax)/cell))/8,y:1};
    return null;
  };
}

export function panelRenderer(canvas) {
  const g=canvas.getContext('2d');
  let pick;
  return {
    draw(s,p,info) {
      begin(g,info);
      pick=info.view==='states'?levels(g,s,info):traces(g,s,p,info);
    },
    pick:(x,y)=>pick?.(x,y)??null,
  };
}
