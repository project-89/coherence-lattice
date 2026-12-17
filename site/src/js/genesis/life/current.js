import {layer,circle,dot,rim,light,stroke,caption} from './glass.js';
import {plankton,thread} from './fins.js';
import {W,H,WAKE_RADIUS,short,period,feeler,localWater} from './pool.js';
import {centre} from './wake.js';
import {differences,windings,fieldKey,probeLens,gapTrace,waterClock} from './wake-view.js';
import {wrap} from '../world/field.js';

// Show exactly one period with square sites. In portrait, turn the whole
// pool clockwise. Undo the same turn and inset before recording a point.
function projection({width,height}) {
  const rotate=height>width;
  const across=rotate?height:width,down=rotate?width:height;
  const unit=Math.min(across/W,down/H),w=W*unit,h=H*unit;
  const left=(across-w)/2,top=(down-h)/2;
  const pick=(x,y)=>{
    const u=((rotate?y:x)*across-left)/w;
    const v=((rotate?1-x:y)*down-top)/h;
    return u>=0&&u<=1&&v>=0&&v<=1?{x:u,y:v}:null;
  };
  return {rotate,left,top,w,h,unit,pixel:1/unit,pick};
}

// A compact CPU colour pass works without WebGL. Interpolate *phasors* at
// site centres, including the wrap seams. No decorative waves or time source.
function waterImage(canvas) {
  const surface=canvas.ownerDocument.createElement('canvas');
  const c=surface.getContext('2d');
  const u=new Float32Array(W*H),v=new Float32Array(W*H);
  let out,grain;
  const ridge=x=>1/(1+x*x);
  return (ctx,f,other,view,w,h,fine=false)=>{
    const scale=view==='close'?10:Math.min(11,Math.max(5,Math.round(w/98)));
    const cols=W*scale,rows=H*scale;
    if(surface.width!==cols||surface.height!==rows||!out){
      surface.width=cols;surface.height=rows;out=c.createImageData(cols,rows);
      grain=Int8Array.from({length:cols*rows},(_,i)=>((Math.imul(i^(i>>>5),0x8da6b343)>>>29)-4));
    }
    const data=out.data,compare=view==='tracks',mesh=view==='mesh';
    for(let i=0;i<f.count;i++){
      if(compare){
        const gap=Math.abs(wrap(f.phase[i]-other.phase[i]));
        // A microradian offset keeps true equality dark even on the log view.
        u[i]=fine?Math.min(1,Math.log1p(gap*1e6)/Math.log(1001)):gap/Math.PI;
      }else u[i]=Math.sin(f.phase[i]);
      v[i]=Math.cos(f.phase[i]);
    }
    let k=0;
    for(let row=0;row<rows;row++){
      const y=(row+.5)/scale-.5, j=Math.floor(y), t=y-j;
      const line=period(j,H)*W, low=period(j+1,H)*W;
      for(let col=0;col<cols;col++){
        const x=(col+.5)/scale-.5, i=Math.floor(x), s=x-i;
        const left=period(i,W), right=period(i+1,W);
        const a=line+left,b=line+right,d=low+left,e=low+right;
        const top=u[a]+s*(u[b]-u[a]), bottom=u[d]+s*(u[e]-u[d]);
        const r=top+t*(bottom-top),noise=grain[k>>2]*.52;
        if(compare) {
          if(fine){
            data[k++]=5+205*r*r+noise;data[k++]=15+68*r+noise;data[k++]=30+135*r+noise;
          }else{
            data[k++]=5+110*r+noise;data[k++]=15+27*r+noise;data[k++]=30+50*r+noise;
          }
        } else {
          const q=(1-t)*(v[a]+s*(v[b]-v[a]))+t*(v[d]+s*(v[e]-v[d]));
          const swell=(1+r)*.5, high=swell*swell;
          const edge=(bottom-top)*.6+(u[b]-u[a])*.4;
          const crest=high*ridge(8*q), pearl=ridge(26*(r-.64))+.4*ridge(33*(r-.29));
          const light=(.5+.5*q)*(high+.44)*(1+edge*.74);
          const streak=crest*(1.3+edge)+pearl*.52;
          const depth=mesh?.39:1;
          data[k++]=2+depth*(3+4*swell+9*high+14*light+16*streak+noise);
          data[k++]=10+depth*(5+10*swell+33*high+19*light+27*streak+noise);
          data[k++]=20+depth*(11+14*swell+25*high+28*light+24*streak+10*(1-q)+noise);
        }
        data[k++]=255;
      }
    }
    c.putImageData(out,0,0);
    if(view!=='close')ctx.drawImage(surface,0,0,w,h);
    return surface;
  };
}

// Point lights correspond one-to-one with field sites. The analytical lens
// shows actual bond parameters, with the end points repeated at either edge.
function sites(c,f,mesh,px,hands=mesh) {
  if(mesh) {
    for(const [dx,dy,K] of [[1,0,f.east],[0,1,f.south]]) {
      const paths=Array.from({length:16},()=>new Path2D());
      for(let i=0;i<f.count;i++) {
        const x=i%W+.5,y=Math.floor(i/W)+.5;
        const q=paths[Math.min(15,Math.floor(K[i]*4.6))];
        q.moveTo(x,y);q.lineTo(x+dx,y+dy);
        if(x+dx>W){q.moveTo(x-W,y);q.lineTo(x+dx-W,y);}
        if(y+dy>H){q.moveTo(x,y-H);q.lineTo(x,y+dy-H);}
      }
      paths.forEach((path,i)=>{
        const q=i/15;
        c.strokeStyle='rgba('+(49+120*q)+','+(140+115*q)+','+(193+18*q)+','+(.085+.64*q)+')';
        c.lineWidth=px*.4+.12*q;c.stroke(path);
      });
    }
  }
  c.beginPath();
  for(let i=0;i<f.count;i++) {
    const x=i%W+.5,y=Math.floor(i/W)+.5, phase=f.phase[i];
    if(hands){
      c.moveTo(x,y);c.lineTo(x+.3*Math.cos(phase),y+.3*Math.sin(phase));
    } else {
      const r=(.68+.31*Math.cos(phase))*(.055+.28*px);
      c.moveTo(x+r,y);c.arc(x,y,r,0,2*Math.PI);
    }
  }
  if(hands){stroke(c,'#ccefff9a',Math.max(.073,.91*px));}
  else{c.fillStyle='#a1e9ff55';c.fill();}
}

function periodic(c,x,y,margin,draw) {
  // Include all copies whose bounding boxes meet this period.
  for(let i=Math.ceil((-margin-x)/W);i<=Math.floor((W+margin-x)/W);i++)
    for(let j=Math.ceil((-margin-y)/H);j<=Math.floor((H+margin-y)/H);j++) {
      c.save();c.translate(i*W,j*H);draw();c.restore();
    }
}

function footprint(c,x,y,r,age,tint,px) {
  if(age<0||age>=28)return;
  periodic(c,x,y,r,()=>{
    c.save();c.globalAlpha=1-age/28;
    if(age<12)light(c,x,y,r,tint+'88');
    circle(c,x,y,r);c.setLineDash([.26,.38]);stroke(c,tint+'92',px*.86);
    c.setLineDash([]);
    circle(c,x,y,(1-age/28)*r);stroke(c,tint,Math.max(.058,px*.97));
    c.restore();
  });
}

function comparison(c,s,px) {
  const live='#9effe3', twin='#ffd993';
  for(const [pool,dashed,col] of [[s.twin,true,twin],[s.live,false,live]]) {
    for(const b of pool.bodies){
      periodic(c,b.x,b.y,Math.min(28,s.t*.18)+1,()=>thread(c,b,s.t,col,px,dashed));
    }
  }
  for(const [i,b] of s.live.bodies.entries()) {
    const other=s.twin.bodies[i];
    if(i===s.selected) {
      const dx=short(other.x-b.x,W),dy=short(other.y-b.y,H);
      periodic(c,b.x,b.y,Math.max(Math.abs(dx),Math.abs(dy))+2,()=>{
        c.save();c.setLineDash([.08,.33]);
        c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x+dx,b.y+dy);
        stroke(c,'#fff9e8ca',Math.max(px,.07)); c.restore();
      });
    }
    for(const [a,col] of [[other,twin],[b,live]]){
      periodic(c,a.x,a.y,1.6,()=>{
        c.save(); c.translate(a.x,a.y); c.rotate(a.yaw);
        light(c,0,0,1.5,col+'66');
        if(a===b){
          c.beginPath();c.moveTo(.77,0);c.lineTo(-.46,.4);c.lineTo(-.26,0);c.lineTo(-.46,-.4);
          c.closePath();c.fillStyle=live;c.fill();stroke(c,'#042130cc',px*.8);
        } else {
          circle(c,0,0,.76);stroke(c,twin,Math.max(.13,px));
          c.beginPath(); c.moveTo(.75,0);c.lineTo(1.22,0);stroke(c,twin,Math.max(.09,px));
        }
        if(i===s.selected){circle(c,0,0,1.46);stroke(c,col,px);}
        c.restore();
      });
    }
  }
}

function signals(c,b,i,selected,px) {
  for(const side of [-1,1]){
    const [x,y]=feeler(b,side),k=side<0?b.kl:b.kr;
    c.beginPath();c.moveTo(b.x,b.y);c.lineTo(x,y);
    stroke(c,'#07162a',.42);stroke(c,i===selected?'#ffdf93':'#ffe4bc',Math.max(px*.4,k*.095));
    dot(c,x,y,.28,'#ffe6b4');
  }
  dot(c,b.x,b.y,.45,i===selected?'#ffc362':'#ffffff');
  c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x+Math.cos(b.yaw),b.y+Math.sin(b.yaw));
  stroke(c,'#ffbd89',Math.max(px,.105));
}

// The lens co-rotates with the body. The dial hands stay in clock coordinates,
// independent of the body's heading. Draw only this swimmer in the close-up.
function microscope(b,w,h){
  const a=-Math.PI/2-b.yaw,cs=Math.cos(a),sn=Math.sin(a);
  const size=Math.min(w/8.3,h/8.85),scale=size/b.radius;
  const bx=b.x,by=b.y;
  const x=w/2,y=h*.515;
  const radius=Math.hypot(w*.5,h*.52)/scale;
  const pick=(u,v)=>{
    const dx=(u*w-x)/scale,dy=(v*h-y)/scale;
    return {x:period(bx+cs*dx+sn*dy,W)/W,y:period(by-sn*dx+cs*dy,H)/H};
  };
  return {a,scale,x,y,radius,size,pick};
}
function dial(c,x,y,r,hand,[u,v],side){
  const blue='#8bf6ff',gold='#ffe098';
  c.save();c.translate(x,y);
  dot(c,0,0,r,'#061427de');
  circle(c,0,0,r);stroke(c,'#c4eee89c',1.05);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,l=(j%3===0?.78:.88)*r;
    c.beginPath();c.moveTo(l*Math.cos(a),l*Math.sin(a));
    c.lineTo(r*Math.cos(a),r*Math.sin(a));stroke(c,'#c4eee884',.85);
  }
  for(const [dx,dy,tint] of [[u*.85,v*.85,blue],[.61*Math.cos(hand),.61*Math.sin(hand),gold]]){
    const X=r*dx,Y=r*dy;
    c.beginPath();c.moveTo(0,0);c.lineTo(X,Y);
    stroke(c,tint,Math.max(1.5,r*.059));
    light(c,X,Y,r*.42,tint+'69');
    dot(c,X,Y,Math.max(1.8,r*.09),tint);
  }
  dot(c,0,0,Math.max(1.25,r*.055),'#ffffff');
  const fs=Math.max(10,Math.min(13,r*.34));
  caption(c,side<0?'LEFT':'RIGHT',0,-r-fs*1.27,fs);
  c.restore();
}
function closeUp(c,s,info,lens,surface) {
  const {width:w,height:h}=info, {f,bodies}=s.live;
  const b=bodies[s.selected],{x,y,a,scale,radius,size}=lens;
  c.save();
  c.translate(x,y);c.scale(scale,scale);c.rotate(a);c.translate(-b.x,-b.y);
  const left=Math.floor((b.x-radius)/W),right=Math.floor((b.x+radius)/W);
  const top=Math.floor((b.y-radius)/H),bottom=Math.floor((b.y+radius)/H);
  for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++)c.drawImage(surface,i*W,j*H,W,H);
  // Individual site hands follow the changing water, including sites on
  // the opposite edge when the field wraps through this camera.
  c.beginPath();
  for(let row=Math.floor(b.y-radius);row<b.y+radius;row++)
    for(let col=Math.floor(b.x-radius);col<b.x+radius;col++){
      const phase=f.phase[period(col,W)+period(row,H)*W]-a;
      c.moveTo(col+.5,row+.5);
      c.lineTo(col+.5+.16*Math.cos(phase),row+.5+.16*Math.sin(phase));
    }
  stroke(c,'#90eeff55',Math.min(.046,1.62/scale));
  const near=(u,v)=>[b.x+short(u-b.x,W),b.y+short(v-b.y,H)];
  for(const d of bodies)footprint(c,...near(d.wx,d.wy),WAKE_RADIUS,s.t-d.last,'#a7ffdc',1/scale);
  if(s.drop)footprint(c,...near(s.drop.x,s.drop.y),4,s.t-s.drop.tick,'#ffe4a0',1/scale);
  plankton(c,b,s.t,1/scale,s.selected,true);
  c.restore();
  rim(c,w,h,.59);
  for(const side of [-1,1]){
    const water=localWater(f,...feeler(b,side));
    dial(c,x+side*size*1.52,y-size*1.65,size*.72,side<0?b.left:b.right,water,side);
  }
  const fs=Math.max(10,Math.min(13,w/36));
  caption(c,'● WATER',x-Math.min(86,w*.21),h-fs*1.9,fs,'#89f5ff');
  caption(c,'● SIDE CLOCK',x+Math.min(86,w*.21),h-fs*1.9,fs,'#ffe098');
}

export function poolRenderer(canvas) {
  const frame=layer(canvas), paint=waterImage(canvas);
  let pick;
  return {
    pick(x,y){return pick?.(x,y)??null;},
    draw(s,p,info) {
      const c=frame(info),{view,width,height}=info;
      const pool=view==='twin'?s.twin:s.live, mesh=view==='mesh';
      if(view==='probe'&&s.flat){
        pick=()=>({x:.5,y:.5});
        return probeLens(c,s,width,height);
      }
      const map=projection(info);
      const {rotate,left,top,w,h,unit,pixel}=map;
      if(view==='close'&&pool.bodies.length){
        const lens=microscope(pool.bodies[s.selected],width,height);
        pick=lens.pick;
        closeUp(c,s,info,lens,paint(c,pool.f,s.twin.f,view,w,h));
        return;
      }
      pick=map.pick;
      c.save();
      if(rotate){c.translate(width,0);c.rotate(Math.PI/2);}
      c.translate(left,top);
      // Wrapped bodies and trails can straddle a seam, but never the margins.
      c.beginPath();c.rect(0,0,w,h);c.clip();
      if(view!=='echo')paint(c,pool.f,s.twin.f,view==='close'?'water':view,w,h,!!s.test);
      rim(c,w,h,s.removed===null?.56:.84);
      c.scale(unit,unit);
      if(view==='tracks'){
        if(s.test){
          c.save();c.globalAlpha=.37;sites(c,pool.f,false,pixel);c.restore();
          const q=s.test.q,age=s.t-s.test.at;
          footprint(c,q%W+.5,Math.floor(q/W)+.5,2.7,age,'#ffdae6',pixel);
        }
        comparison(c,s,pixel);
      }
      else {
        if(view==='echo')differences(c,s,pixel);
        else sites(c,pool.f,mesh,pixel,mesh||view==='vortices'||!pool.bodies.length);
        if(view==='vortices')windings(c,pool.f,periodic,pixel);
        for(const d of pool.bodies)footprint(c,d.wx,d.wy,WAKE_RADIUS,s.t-d.last,'#a7ffdc',pixel);
        for(const [i,d] of pool.bodies.entries()){
          periodic(c,d.x,d.y,mesh?3:Math.min(15,s.t*.18+4),()=>{
            if(mesh)signals(c,d,i,s.selected,pixel);
            else plankton(c,d,s.t,pixel,i,i===s.selected);
          });
        }
      }
      const drop=s.drop;
      if(drop)footprint(c,drop.x,drop.y,4,s.t-drop.tick,'#ffd290',pixel);
      c.restore();
      const fs=Math.max(9,Math.min(12,width*.02));
      if(!pool.bodies.length&&view!=='tracks'&&view!=='echo'&&view!=='vortices')
        waterClock(c,pool.f,s.test?.q??centre(pool.f),width,height,rotate);
      if(view==='echo'||view==='vortices')fieldKey(c,s,view,width,height);
      if(view==='probe')caption(c,pool.bodies.length?'Lift swimmers first':'Level clocks first',width/2,height-2*fs,fs);
      if(view==='close'&&!pool.bodies.length)caption(c,'No swimmers',width/2,height-2*fs,fs);
      if(view==='tracks') {
        if(s.readers!==null)gapTrace(c,s,width,height);
        if(s.test)caption(c,'WATER GAP  ·  LOG TO 1 mrad',width/2,height-fs*2,fs,'#ffb9da');
        if(pool.bodies.length){
          const span=Math.min(width*.34,213),y=height-fs*(s.test&&width<530?4.1:2);
          caption(c,'▲  LIVE',width/2-span,y,fs,'#abffe8');
          caption(c,'○  TWIN',width/2+span,y,fs,'#ffdf95');
        }else if(!s.test)caption(c,'Phase gap between pools',width/2,height-fs*2,fs,'#ffcede');
      }
      if(view==='twin')caption(c,s.readers!==null?'TWIN  ·  READER':!pool.bodies.length?'TWIN  ·  NO SWIMMERS':'TWIN  ·  '+({same:'IDENTICAL',quiet:'NO WAKES',others:'NO NEIGHBOUR WAKES',fixed:'FIXED BODY LINKS',blind:'NO SENSING'})[p.control],
        width/2,height-fs*2,fs,'#ffdf95');
    }
  };
}
