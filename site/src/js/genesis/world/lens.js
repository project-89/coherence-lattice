// The same ocean under a second instrument. Left: the actual reporting
// partition. Right: all tips in a selected square and the propagated bound.
import {pixels} from '../gl.js';
import {side,atLevel} from './optics.js';

const TAU=2*Math.PI, gold='#ffcc79', aqua='#79e7fa', white='#fff5df', rose='#ff688b', grey='#a0b9c6';
const max=(a,b)=>Math.max(a,b);
function layout(width,height){
  const wide=width>height*1.12&&width>=500;
  const stacked=!wide&&height>312;
  const tall=height>=545;
  const size=Math.max(30,Math.floor(Math.min(wide?width*.49:width-16,height-47,
    stacked?(tall?height*.57:height*.52):height)));
  const separation=wide?Math.min(width*.06,size*.19):0;
  const center=width*.5;
  const x=Math.floor(wide?center-size-separation*.5:center-size/2);
  const y=Math.floor((stacked?0:(height-size-42)/2)+23);
  const r=wide?size*.324:Math.min(width*.24,(height-size-99)*.34);
  return {x,y,size,unit:size/side,wide,stacked,r,
    ox:wide?center+size*.46+separation*.5:width*.29,oy:wide?height*.484:y+size+(height-y-size+20)*.5};
}

export function lensRenderer(canvas){
  const ctx=canvas.getContext('2d',{alpha:false});
  let rect;
  function rule(x,y,X,Y,ink,width=1) {
    ctx.strokeStyle=ink;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
  }
  function circle(x,y,r,ink,weight=0){
    if(r<=0)return;
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(weight){ctx.strokeStyle=ink;ctx.lineWidth=weight;ctx.stroke();}
    else {ctx.fillStyle=ink;ctx.fill();}
  }
  function write(t,x,y,ink,limit,size=12,font='Inter Variable',align='center'){
    ctx.font='500 '+size+'px "'+font+'"';
    ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillStyle=ink;
    ctx.fillText(t,x,y,max(10,limit));
  }
  const mono=(t,x,y,c,w,s)=>write(t,x,y,c,w,s,'IBM Plex Mono');

  function quilt(lens,p,b) {
    const {x:X,y:Y,size,u=b.unit}=b;
    const shade=ctx.createLinearGradient(X,Y,X+size,Y+size);
    shade.addColorStop(0,'#162a3b');shade.addColorStop(.45,'#082334');shade.addColorStop(1,'#10212d');
    ctx.fillStyle=shade;ctx.fillRect(X,Y,size,size);
    for(let k=0;k<lens.levels.length;k++){
      const level=lens.levels[k],span=(1<<k)*u;
      for(let a=0;a<level.n*level.n;a++){
        if(!level.accepted[a])continue;
        const x=X+(a%level.n)*span,y=Y+Math.floor(a/level.n)*span;
        const up=level.y[a]>p.waterline;
        const color=up?gold:aqua;
        // Height changes luminance, tile width represents actual coverage.
        const strength=Math.min(1,Math.abs(level.y[a]-p.waterline));
        ctx.fillStyle=up?'#f7a442':'#1da7cf';
        ctx.globalAlpha=.17+.42*strength;
        ctx.fillRect(x,y,span-.38,span-.38);ctx.globalAlpha=1;
        const ox=x+span/2,oy=y+span/2,r=.34*span;
        const px=ox+level.x[a]*r,py=oy-level.y[a]*r;
        if(span>11){
          const d=ctx.createRadialGradient(px,py,0,px,py,.85*span);
          d.addColorStop(0,color+'88');d.addColorStop(1,color+'00');
          ctx.fillStyle=d;ctx.fillRect(x,y,span-.7,span-.7);
          circle(ox,oy,r,color+'66',.7);rule(ox,oy,px,py,color,1.15);
          circle(px,py,Math.min(3.1,r*.18),white);
        }else if(span>4)circle(px,py,Math.min(1.3,.14*span),color);
      }
    }
    if(lens.lost){
      ctx.fillStyle=rose;
      for(let i=0;i<lens.wrong.length;i++)if(lens.wrong[i])
        ctx.fillRect(X+(i%side)*u,Y+Math.floor(i/side)*u,u-.12,u-.12);
    }
    const q=atLevel(lens);
    const left=X+q.left*u,top=Y+q.top*u,edge=q.width*u;
    ctx.strokeStyle='#020b16cc';ctx.lineWidth=4;ctx.strokeRect(left,top,edge,edge);
    ctx.strokeStyle=white;ctx.lineWidth=1.6;ctx.strokeRect(left,top,edge,edge);
    const px=X+(lens.focus%side+.5)*u,py=Y+(Math.floor(lens.focus/side)+.5)*u;
    circle(px,py,max(4,u*.63),'#081624',2);circle(px,py,max(4,u*.63),white,1.2);
    if(b.wide){
      const targetX=b.ox-b.r*1.23, targetY=b.oy;
      ctx.strokeStyle=white+'92';ctx.lineWidth=1;ctx.setLineDash([2,4]);ctx.beginPath();
      ctx.moveTo(left+edge,top+edge/2);
      ctx.bezierCurveTo(X+size+24,top+edge/2,X+size+24,targetY,targetX,targetY);ctx.stroke();ctx.setLineDash([]);
    }
    const heading=p.blind?'Unverified average':'Folding by clearance';
    const count=lens.reads.toLocaleString('en-US');
    const errors=lens.lost.toLocaleString('en-US');
    const small=size<190;
    const w=b.wide?size*1.3:Math.max(size,Math.min(canvas.clientWidth-25,390));
    if(small)mono(count+' groups  ·  '+errors+' wrong',X+size/2,Y-12,lens.lost?rose:white,w,11);
    else{
      write(heading,X,Y-13,lens.lost?rose:white,size*.64,12,'Inter Variable','left');
      write(count+' groups',X+size,Y-13,grey,size*.35,11,'IBM Plex Mono','right');
    }
    mono(small?'4,096 clocks':(lens.lost?errors+' wrong':'No errors')+'  /  4,096 clocks',X+size/2,Y+size+13,lens.lost?rose:grey,w);
  }
  function focus(lens,p,b){
    const {ox,oy,r,wide,size}=b;
    const n=lens.block[lens.focus];
    const q=atLevel(lens), l=lens.levels[0];
    const ink=q.y>p.waterline?gold:aqua;
    const yLine=oy-r*p.waterline;
    const centerX=ox+r*q.x,centerY=oy-r*q.y;
    const pass=Math.abs(q.y-p.waterline)>q.radius+1e-12;
    const band=pass?ink:rose;
    const title=n===1?'One clock':n+' × '+n+' clocks';
    const subtitle=n===1?'Read directly':pass?'All tips agree':'Open this group';
    const color=n===1?white:band;
    const mix=ctx.createRadialGradient(ox,oy,0,ox,oy,r*1.3);
    mix.addColorStop(0,ink+'16');mix.addColorStop(1,ink+'00');circle(ox,oy,r*1.3,mix);
    circle(ox,oy,r,'#7195ab77',.9);
    for(let i=0;i<72;i++){
      const a=TAU*i/72,x=Math.cos(a),y=Math.sin(a),end=r+(i%6?2:5);
      rule(ox+r*x,oy+r*y,ox+end*x,oy+end*y,grey+'97',.7);
    }
    if(n>1) {
      ctx.save();
      const cap=1.26*r;
      ctx.beginPath();ctx.rect(ox-cap,oy-cap,cap*2,cap*2);ctx.clip();
      circle(centerX,centerY,q.radius*r,band+'20');
      circle(centerX,centerY,q.radius*r,band+'cc',1.05);
      ctx.restore();
    }
    ctx.setLineDash([4,4]);rule(ox-1.22*r,yLine,ox+1.22*r,yLine,white+'cc',1.15);ctx.setLineDash([]);
    for(let y=q.top;y<q.top+n;y++)for(let x=q.left;x<q.left+n;x++){
      const i=y*side+x, endX=ox+r*l.x[i],endY=oy-r*l.y[i];
      const col=lens.wrong[i]?rose:l.y[i]>p.waterline?gold:aqua;
      if(n<=8)rule(ox,oy,endX,endY,col+'29',.8);
      circle(endX,endY,Math.min(3.1,r*.041),col+'df');
    }
    rule(ox,oy,centerX,centerY,white,1.8);
    circle(centerX,centerY,4.4,'#0c1825');
    circle(centerX,centerY,3.1,white);
    circle(ox,oy,2,white);
    const tx=wide?ox:canvas.clientWidth*.758;
    const width=wide?size*1.03:canvas.clientWidth*.42;
    const titleSize=Math.min(28,Math.max(14,width*.091));
    write(title,tx,wide?b.y+5:oy-24,white,width,titleSize,'Newsreader Variable');
    write(subtitle,tx,wide?b.y+size-9:oy+2,color,width,Math.min(17,max(12,width*.048)));
    mono('Line '+p.waterline.toFixed(2),tx,wide?b.y+size+13:oy+24,grey,width,11);
  }
  return {
    pick(x,y,{width,height}){
      if(!rect)return null;
      const a=(x*width-rect.x)/rect.size,b=(y*height-rect.y)/rect.size;
      return a>=0&&a<=1&&b>=0&&b<=1?{x:a,y:b}:null;
    },
    draw(s,p,info){
      const {width:w,height:h}=info;
      const d=pixels(canvas,info);
      ctx.setTransform(d,0,0,d,0,0);
      ctx.fillStyle='#040b14';ctx.fillRect(0,0,w,h);
      if(!s.lens){write('Open a larger sheet to use the lens.',w/2,h/2,grey,w-24);return;}
      rect=layout(w,h);
      quilt(s.lens,p,rect);
      if(rect.wide||rect.stacked)focus(s.lens,p,rect);
    }
  };
}
