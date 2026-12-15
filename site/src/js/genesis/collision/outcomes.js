import {AQUA,GOLD,ICE,MUTED,alpha,begin,dot,glow,label,line,ring} from '../matter/art.js';
import {cap} from '../matter/physics.js';
import {outcomeName} from './launches.js';

const VIOLET='#ff96ee', INK='#040b14';
const colours={return:GOLD,exchange:AQUA,timeout:VIOLET,boundary:VIOLET};
const fixed=v=>String(Number(v.toFixed(1)));

// Full field and magnifier both select exact cells. Rows increase upward.
// Slide the magnified region to keep five or seven samples visible
// on both axes when the tapped energy or phase is at an end of the sweep.
function box(x,y,w,h,cols,rows,i0=0,j0=0) {
  const dx=w/cols, dy=h/rows;
  return {x,y,w,h,cols,rows,i0,j0,dx,dy,
    cx:i=>x+(i-i0+.5)*dx,
    cy:j=>y+h-(j-j0+.5)*dy,
    hit(px,py) {
      if(px<x||px>=x+w||py<y||py>=y+h) return null;
      return [i0+Math.floor((px-x)/dx),j0+rows-1-Math.floor((py-y)/dy)];
    }};
}

export function outcomeLayout(plane,focus,{width:w,height:h}) {
  const short=h<190;
  const size=short?10:cap(Math.min(w/65,h/38),10,15);
  const margin=cap(w*.032,9,46), left=Math.max(3.55*size,margin+size*2.45);
  const top=(short?3.3:6.35)*size, bottom=h-(short?3.4:6.6)*size;
  const wide=w>=700 && h>=285;
  const tall=!wide && h>=413 && w>=253;
  const fullWidth=w-left-margin;
  const gap=wide?5*size:0;
  const mainWidth=wide?Math.max((fullWidth-gap)*.63,fullWidth-gap-24*size):fullWidth;
  const mainHeight=tall?(bottom-top-4.8*size)*.60:bottom-top;
  const main=box(left,top,mainWidth,mainHeight,plane.cols,plane.rows);
  let detail;
  if(wide||tall) {
    const a=wide?main.x+main.w+gap:main.x;
    const b=wide?main.y:main.y+main.h+4.8*size;
    const width=w-margin-a, height=bottom-b;
    const rows=height>size*18?7:5, cols=width>size*32?7:5;
    const i=cap(focus.i-Math.floor(cols/2),0,plane.cols-cols);
    const j=cap(focus.j-Math.floor(rows/2),0,plane.rows-rows);
    detail=box(a,b,width,height,cols,rows,i,j);
  }
  return {main,detail,size,short,margin,wide};
}

// Brightness is monotone with nominal duration within each channel. Colour
// and the small glyph encode the channel. No cell blends between outcomes.
const palette={
  exchange:[[10,34,91],[9,91,148],[4,165,180],[47,216,190],[156,255,231]],
  return:[[56,22,57],[98,38,57],[169,73,43],[226,113,40],[255,204,115]],
};
function tone(q) {
  if(q.exit==='timeout'||q.exit==='boundary') return '#ac2798';
  const u=cap((q.time-28)/35)*4;
  const k=Math.min(3,Math.floor(u));
  const a=palette[q.exit][k], b=palette[q.exit][k+1];
  return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*(u-k))).join(',')+')';
}

function glyph(g,x,y,exit,r,c) {
  if(exit==='exchange') dot(g,x,y,r,c);
  else if(exit==='return') line(g,x-r*1.55,y,x+r*1.55,y,c,Math.max(1,r*.9));
  else {
    g.beginPath();g.moveTo(x,y-r*1.65);g.lineTo(x+r*1.5,y);
    g.lineTo(x,y+r*1.65);g.lineTo(x-r*1.5,y);g.closePath();
    g.fillStyle=c;g.fill();
  }
}

function paintCells(g,b,plane,detail,size,dpr) {
  const {i0,j0,cols,rows,dx,dy,cx,cy}=b;
  const side=Math.min(dx,dy);
  const gap=detail?2:Math.min(1/dpr,side*.072);
  const px=v=>Math.round(v*dpr)/dpr;
  const glyphSize=cap(.12*side,.8,2);
  const specials=[];
  for(let j=j0;j<j0+rows;j++) for(let i=i0;i<i0+cols;i++) {
    const q=plane.grid[j][i], x=cx(i), y=cy(j);
    const l=px(x-dx/2), t=px(y-dy/2);
    const w=px(x+dx/2)-l-gap, h=px(y+dy/2)-t-gap;
    g.fillStyle=tone(q);
    g.fillRect(l,t,w,h);
    if(detail) {
      g.fillStyle=alpha(INK,.56);
      g.fillRect(l,t,w,h);
      g.fillStyle=alpha(ICE,.13);
      g.fillRect(l,t,w,1/dpr);
      const font=Math.min(size,dy*.62,dx*.28);
      const colour=colours[q.exit];
      if(dx>font*4.4) glyph(g,x-dx*.385,y,q.exit,font*.155,colour);
      label(g,q.time.toFixed(1),x-.5,y-.5,ICE,'center',font);
    } else if(q.exit==='timeout'||q.exit==='boundary'||q.crossings>1) specials.push([x,y,q]);
    else if(side>=6) glyph(g,x-gap*.5,y-gap*.5,q.exit,glyphSize,alpha(ICE,.44));
  }
  // An edge between unlike neighbours is a change between sampled launches,
  // with no interpolation of an unmeasured transition energy.
  if(!detail) {
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      const q=plane.grid[j][i], x=cx(i)-dx/2-gap*.5, y=cy(j)-dy/2-gap*.5;
      if(i && q.exit!==plane.grid[j][i-1].exit)
        line(g,x,y,x,y+dy,alpha(ICE,.83),1.15);
      if(j && q.exit!==plane.grid[j-1][i].exit)
        line(g,x,y+dy,x+dx,y+dy,alpha(ICE,.83),1.15);
    }
    for(const [x,y,q] of specials) {
      const r=cap(side*.25,1.7,4.5);
      if(q.exit==='return') {
        ring(g,x,y,r,INK,2.4);ring(g,x,y,r,GOLD,1.1);
      } else {
        glow(g,x,y,side*1.65,VIOLET,.45);
        glyph(g,x,y,q.exit,r+1,INK);
        glyph(g,x,y,q.exit,r,VIOLET);
      }
    }
  }
}

function axes(g,b,plane,detail,{short,size}) {
  const {x,y,w,h,cx,cy,rows,cols,i0,j0}=b;
  if(!short) {
    const vertical=plane.vibration?'Launch phase':w>size*30?'Vibration · kcal/mol':'H₂ vibration';
    const horizontal=detail?'Time · fs':w<size*30?'Impact · kcal/mol':'Impact energy · kcal/mol';
    label(g,detail?'Magnified':vertical,x,y-1.46*size,ICE,'left',size);
    label(g,horizontal,x+w,y-1.46*size,MUTED,'right',size);
  }
  const font=detail?Math.min(size,b.dy*.69,b.dx*.29):size;
  const stride=detail?1:b.dy>size*1.5?1:b.dy>size*.75?2:b.dy>size*.41?4:b.dy>size*.24?6:8;
  for(let j=j0;j<j0+rows;j++) {
    if(!detail && j%stride!==0) continue;
    const q=plane.grid[j][0];
    const text=plane.vibration?q.phase+'°':fixed(q.vibration);
    label(g,text,x-size*.66,cy(j),MUTED,'right',font);
    line(g,x-size*.44,cy(j),x-1.5,cy(j),alpha(MUTED,.65));
  }
  const strideX=detail?1:w<400?10:w<720?4:2;
  for(let i=i0;i<i0+cols;i++) {
    if(!detail && i%strideX!==0) continue;
    const text=fixed(plane.grid[0][i].incident);
    label(g,text,cx(i),y+h+size*1.15,MUTED,'center',font);
    line(g,cx(i),y+h+1,cx(i),y+h+size*.45,alpha(MUTED,.65));
  }
}

function markRegion(g,layout,focus) {
  const {main:b,detail:c}=layout;
  const {cx,cy,dx,dy}=b;
  const px=cx(focus.i), py=cy(focus.j);
  const size=Math.min(dx,dy);
  if(c) {
    const left=cx(c.i0)-dx/2, top=cy(c.j0+c.rows-1)-dy/2;
    const w=dx*c.cols,h=dy*c.rows;
    g.lineWidth=2.8;g.strokeStyle=alpha(INK,.68);g.strokeRect(left,top,w,h);
    g.lineWidth=1;g.strokeStyle=ICE;g.strokeRect(left,top,w,h);
    const d=Math.min(w/5,h/5,7);
    for(const i of [0,1]) for(const j of [0,1]) {
      const x=left+w*i,y=top+h*j;
      line(g,x,y,x+d*(1-2*i),y,ICE,1.85);
      line(g,x,y,x,y+d*(1-2*j),ICE,1.85);
    }
    const x=c.cx(focus.i), y=c.cy(focus.j);
    g.strokeStyle=ICE;g.lineWidth=1.8;
    g.strokeRect(x-c.dx/2,y-c.dy/2,c.dx-2,c.dy-2);
  }
  const r=cap(.65*size,4.6,13);
  g.save();
  g.beginPath();g.rect(b.x,b.y,b.w,b.h);g.clip();
  for(const [x,y] of [[b.x,py],[b.x+b.w,py],[px,b.y],[px,b.y+b.h]]) {
    const startX=px+Math.sign(x-px)*(r+1),startY=py+Math.sign(y-py)*(r+1);
    line(g,startX,startY,x,y,alpha(INK,.46),2);
    line(g,startX,startY,x,y,alpha(ICE,.75),.75);
  }
  g.restore();
  ring(g,px,py,r,INK,3.5);
  ring(g,px,py,r,ICE,1.65);
}

function captions(g,w,h,plane,focus,layout,selected) {
  const {margin:m,size:f,short}=layout;
  const q=focus.shot, tiny=w<310;
  const title=tiny?'Archive · '+plane.atom:'Archive · '+plane.atom+' + H₂';
  const condition=plane.vibration ?
    (tiny?'Vib. ':'Vibration ')+plane.vibration+' kcal/mol' :
    tiny?'Overview · 0°':'Vibration scan · 0°';
  const top=f*(short ? .95 : 1.45);
  label(g,title,m,top,ICE,'left',f);
  label(g,condition,w-m,top,ICE,'right',f);
  if(w>570) label(g,(plane.rows*plane.cols)+' launches · 0.01 fs step',w*.5,top,MUTED,'center',f);

  const ly=f*(short?2.42:3.4);
  const showKey=w>640;
  const group=showKey?w*.68:w;
  for(const [i,key] of ['return','exchange','timeout'].entries()) {
    const x=m+f*.4+i*(group-2*m)/3;
    glyph(g,x,ly,key,f*.28,colours[key]);
    const count=tiny?'':' '+plane.counts[key];
    label(g,outcomeName(key)+count,x+f*.82,ly,colours[key],'left',f);
  }
  if(showKey) label(g,'Within each colour · brighter is longer',w-m,ly,MUTED,'right',f);

  const foot=h-f*(short ? .95 : 3.04);
  const pick=selected?'Selected':focus.exact?'Preview':'Nearest';
  const excitation=plane.vibration?q.phase+'°':'vib. '+fixed(q.vibration);
  const description=fixed(q.incident)+(tiny?'':' kcal/mol')+' · '+excitation;
  label(g,(w>460?pick+' · ':'')+description,m,foot,ICE,'left',f);
  const status=outcomeName(q.exit)+' · '+q.time.toFixed(2)+' fs';
  label(g,status,w-m,foot,colours[q.exit],'right',f);
  if(!short) {
    const y=h-f*1.15;
    const prompt=selected?'Archive selection':!focus.exact?'Nearest sample · tap to select':
      !plane.vibration && w>=310?'Tap a cell or add vibration to scan phase':'Tap a cell to choose a shot';
    const delta=q.crossings===q.fineCrossings?q.crossings+(q.crossings===1?' crossing':' crossings'):
      'Crossings '+q.crossings+' → '+q.fineCrossings;
    const detail=q.fineTime.toFixed(3)+' fs · '+delta;
    const detailLong='Half step · '+detail;
    if(w>555) {
      label(g,prompt,m,y,MUTED,'left',f);
      label(g,detailLong,w-m,y,MUTED,'right',f);
    } else {
      const text=selected?(tiny?detail:detailLong):prompt;
      label(g,text,m,y,MUTED,'left',f);
    }
  }
}

export function outcomesRenderer(canvas,archive) {
  const g=canvas.getContext('2d');
  let cache,plane,hit;
  return {
    draw(s,p,info) {
      const {width:w,height:h,dpr=1}=info;
      if(!plane || plane.atom!==p.isotope || plane.vibration!==archive.slice(p)*.5)
        plane=archive.plane(p);
      const selected=s.probe?.kind==='outcomes';
      const focus=plane.locate(selected?s.probe:p);
      const key=[w,h,dpr,plane.atom,plane.vibration,focus.i,focus.j,focus.exact,selected].join();
      if(cache===key) return;
      begin(g,info);
      const layout=outcomeLayout(plane,focus,info);
      const {main,detail,size}=layout;
      paintCells(g,main,plane,false,size,dpr);
      if(detail) paintCells(g,detail,plane,true,size,dpr);
      markRegion(g,layout,focus);
      axes(g,main,plane,false,layout);
      if(detail) axes(g,detail,plane,true,layout);
      captions(g,w,h,plane,focus,layout,selected);
      hit=(x,y)=>{
        const xy=main.hit(x*w,y*h) || detail?.hit(x*w,y*h);
        return xy?plane.point(...xy):null;
      };
      cache=key;
    },
    pick:(x,y)=>hit?.(x,y)??null,
  };
}
