// The camera and every hit target are projections only. A saved point is
// always a fine (x,y) cell, independent of viewport, zoom, orbit or tick.
import {pixels} from '../gl.js';
import {index,focus,phase,L,end,dt} from './model.js';

const tau=2*Math.PI;
const fine='#a1ceff',rigid='#ffab67',series='#72ffce',ink='#eaf5ff',dim='#93aec4';
const pens=[fine,rigid,series];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const angles=['Fine','Rigid','Kirchhoff'];
const ramp=[[152,116,240],[101,131,240],[75,197,239],[69,234,216],[169,255,222]];
function palette(light) {
  return Array.from({length:257},(_,i)=>{
    const u=i*3.9999/256,k=Math.floor(u);
    const rgb=ramp[k].map((v,j)=>Math.round(lerp(v,ramp[k+1][j],u-k)*light));
    return '#'+rgb.map(v=>Math.min(255,v).toString(16).padStart(2,'0')).join('');
  });
}
const smooth=palette(1),bright=palette(1.21);
const tint=(t,lit=false)=>(lit?bright:smooth)[Math.round(256*clamp(.5+.5*t))];

function brush(c) {
  function text(x,y,value,color=dim,size=11,align='center',limit=1000,mono=false) {
    c.textAlign=align;c.textBaseline='middle';
    c.font=(mono?'':'500 ')+size+(mono?'px "IBM Plex Mono", monospace':'px "Inter Variable", sans-serif');
    c.fillStyle=color;c.fillText(value,x,y,Math.max(2,limit));
  }
  function path(pts,stroke,width=1,fill=null) {
    if(pts.length===0)return;
    c.beginPath();c.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  function line(a,b,color,width=1){path([a,b],color,width);}
  function circle(x,y,r,fill,stroke,width=1) {
    c.beginPath();c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  function glow(x,y,r,color,strength=.24) {
    if(r<1)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(.35,color+'6a');g.addColorStop(1,color+'00');
    const a=c.globalAlpha;c.globalAlpha=a*strength;
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=a;
  }
  function mark(x,y,i,r) {
    const col=pens[i];
    if(i===1){
      c.fillStyle=col;c.fillRect(x-r,y-r,2*r,2*r);
      if(r>3){c.fillStyle='#411f17';c.fillRect(x-r/2,y-r/2,r,r);}
    }else if(i===2)circle(x,y,r,'#063532',col,1.8);
    else circle(x,y,r,col);
  }
  return {c,text,path,line,circle,glow,mark};
}

function legend(d,w,h,names,extra=[]) {
  const dy=h<220?10:16;
  const size=w<350?10:w<490?11:w>800?13:12;
  const span=Math.min(w*.93,w<520?319:560);
  const include=w>=290&&extra.length;
  const labels=names.map((label,i)=>{
    if(!include||!extra[i])return label;
    const value=w<520?extra[i].replace(' rad','').replace('.0%','%'):extra[i];
    return label+'  '+value;
  });
  const step=span/3;
  labels.forEach((label,i)=>{
    const mid=w/2+(i-1)*step;
    const wide=include?label.length*size*.56:label.length*size*.55;
    // Leave room for the shell's A/B badge when comparing on a phone.
    const tight=w<395;
    const x=tight?40+i*(w-36)/3:mid-Math.min(step-23,wide)*.5;
    d.mark(x-6,dy,i,i===2?4:3);
    d.text(x+5,dy,label,pens[i],size,'left',tight?(w-36)/3-16:step-17);
  });
}

function frame(s,p) {
  const {fine:g,rigid,series,b}=s,{y,z}=focus(s,p);
  const layer=new Float64Array(L*L);
  for(let j=0;j<L;j++)for(let i=0;i<L;i++){
    layer[j*L+i]=phase(g,index(g,i,j,p.layer));
  }
  const profiles=[layer.slice(s.y*L,(s.y+1)*L)];
  for(const model of [rigid,series]) {
    const row=[];
    for(let x=0;x<L/b;x++){
      row.push(phase(model,index(model,x,y,z)));
    }
    profiles.push(row);
  }
  return {layer,max:s.extent,profiles};
}

// The vertical coordinate on the wave table is angle. The physical z axis
// chooses the slice, and becomes visible as a spatial axis in the block lens.
function sheet(d,s,p,f,info,top,bottom,add) {
  const {c,path,line,circle,glow}=d;
  const {width:w,yaw,pitch,zoom}=info;
  const {b}=s,h=bottom-top;
  const {x:bx,y:by}=focus(s,p);
  const a=.31+yaw,co=Math.cos(a),si=Math.sin(a);
  const tilt=clamp(.51+pitch,-1.35,1.42);
  const span=Math.abs(co)+Math.abs(si);
  const z=clamp(zoom,.5,2.2),focusWeight=clamp((z-1)*1.3);
  const cx=lerp(16,(bx+.5)*b,focusWeight),cy=lerp(16,(by+.5)*b,focusWeight);
  const baseW=Math.min(w*.91,Math.max(w*.69,h*2.53))/span;
  const width=baseW*z;
  const depth=Math.min(baseW*.9,h*.91/span)*Math.sin(tilt)*z;
  const lift=h*.24*Math.cos(tilt)*Math.sqrt(z);
  const yBase=top+h*.49;
  function project(i,j,v) {
    const x=(i-cx)/L,y=(j-cy)/L,D=si*x+co*y;
    return {x:w*.5+width*(co*x-si*y),y:yBase+depth*D-lift*v,d:D};
  }
  const P=Array.from({length:L},(_,j)=>Array.from({length:L},(_,i)=>{
    const t=f.layer[L*j+i]/f.max,q=project(i+.5,j+.5,t);
    q.t=t;q.i=i;q.j=j;
    if(q.y>=top&&q.y<=bottom)add(q,i,j);
    return q;
  }));
  c.save();c.beginPath();c.rect(0,top,w,h);c.clip();
  const plane=(i,j)=>project(i,j,-1.05);
  const footprint=[plane(0,0),plane(L,0),plane(L,L),plane(0,L)];
  path([...footprint,footprint[0]],'#75afce35',.75,'#07203b48');
  for(let i=0;i<=L;i+=b){
    line(plane(i,0),plane(i,L),'#88afec25',.7);
    line(plane(0,i),plane(L,i),'#88afec25',.7);
  }
  // Light falling through the lattice makes the height of the sheet legible.
  for(let j=0;j<L;j++)for(let i=0;i<L;i++) {
    const q=P[j][i];
    if(i===0||j===0||i===L-1||j===L-1||(j%b===0&&i%b===0)){
      const t=plane(i+.5,j+.5);
      c.globalAlpha=.06+.1*(q.t+1)/2;
      line(q,t,tint(q.t),.8);circle(t.x,t.y,1.15,fine);
    }
    if(j%3===0&&i%3===0)glow(q.x,q.y,clamp(baseW*.11,22,110),q.t>.1?'#0d958c':'#2c42b6',.12);
  }
  c.globalAlpha=1;
  // Each strip is bounded by two adjacent data rows. Only the colour between
  // samples is interpolated. There is no extrapolated motion or displacement.
  const direction=co>=0?1:-1;
  for(let k=0;k<L;k++){
    const j=direction===1?k:L-1-k,row=P[j],prior=P[j-direction];
    const left=row[0],right=row[L-1];
    let color;
    if(Math.abs(left.x-right.x)<2)color='#80ceef';
    else{
      color=c.createLinearGradient(left.x,0,right.x,0);
      row.forEach((q,i)=>color.addColorStop(i/(L-1),tint(q.t)));
    }
    if(prior){
      const closed=[...row,...prior.slice().reverse()];
      path(closed,null,0,'#06102551');
      c.globalAlpha=.095;path(closed,null,0,color);c.globalAlpha=1;
      for(let i=0;i<L;i++){
        const boundary=i%b===0;
        c.globalAlpha=boundary?.62:.32;
        line(prior[i],row[i],tint(row[i].t),boundary?.85:.55);
      }
    }
    c.globalAlpha=.16;path(row,color,3.2);
    c.globalAlpha=j%b===0||!k||k===L-1?.92:.71;
    path(row,color,j%b===0?1.25:.78);
    c.globalAlpha=1;
    for(const q of row) {
      const r=clamp(baseW*.0019,.65,1.45)*(1+.37*q.d);
      circle(q.x,q.y,r,tint(q.t,true));
    }
  }
  const row=P[s.y];
  path(row,'#a8effe50',5);path(row,'#efffff',1.25);
  for(const q of row)circle(q.x,q.y,1.6,'#e7f9ff');
  const corners=[];
  const x0=bx*b,y0=by*b,x1=x0+b-1,y1=y0+b-1;
  for(let x=x0;x<=x1;x++)corners.push(P[y0][x]);
  for(let y=y0+1;y<=y1;y++)corners.push(P[y][x1]);
  for(let x=x1-1;x>=x0;x--)corners.push(P[y1][x]);
  for(let y=y1-1;y>=y0;y--)corners.push(P[y][x0]);
  path([...corners,corners[0]],'#f1ffff',1.35,'#dcffff37');
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
    const q=P[j][i];glow(q.x,q.y,clamp(baseW*.022,5,13),'#e5ffff',.48);circle(q.x,q.y,w<380?1.4:2,ink);
  }
  const q=P[s.y][s.x];
  glow(q.x,q.y,27,'#e1faff',.6);
  circle(q.x,q.y,6.5,'#051425b2','#edffff',1.4);
  circle(q.x,q.y,2.2,'#fff');
  c.restore();
}

function section(d,s,f,w,h,top,add) {
  const {c,path,line,mark,text,glow}=d;
  const short=h<280,showAxis=w>=460&&h>=270;
  const left=showAxis?Math.max(65,w*.1):w*.055,right=w-(showAxis?left:w*.055);
  const middle=(top+h)*.5-2,height=(h-top)*.39;
  const X=x=>left+x/L*(right-left),Y=a=>middle-height*a/f.max;
  const block=Math.floor(s.x/s.b)*s.b;
  c.fillStyle='#a0e4ff0f';c.fillRect(X(block),Y(f.max),X(s.b)-left,height*2);
  for(let i=0;i<=L;i+=s.b){
    const x=X(i);
    line({x,y:Y(f.max)},{x,y:Y(-f.max)},'#b0d8f225');
  }
  line({x:left,y:middle},{x:right,y:middle},'#b5cde15c');
  if(showAxis){
    for(const v of [f.max,0,-f.max])
      text(left-7,Y(v),v?v.toFixed(2):'rad',dim,10,'right',left-12,true);
  }
  const curves=f.profiles.map((values,i)=>Array.from(values,(v,j)=>({
    x:X((j+.5)*(i?s.b:1)),y:Y(v)
  })));
  curves[0].forEach((q,i)=>add(q,i,s.y));
  path(curves[0],fine+'1d',6);
  path(curves[0],fine,1.45);
  curves[0].forEach(q=>mark(q.x,q.y,0,short?1.2:1.7));
  for(const i of [1,2]){
    const pts=curves[i];
    if(i===1)c.setLineDash([4,4]);
    path(pts,pens[i]+'23',4);path(pts,pens[i],1.45);c.setLineDash([]);
  }
  for(const i of [2,1])curves[i].forEach((q,j)=>{
    const r=i===2?(short?3.5:4.6):(short?1.9:2.5);
    if(j===Math.floor(s.x/s.b))glow(q.x,q.y,17,pens[i],.36);
    mark(q.x,q.y,i,r);
  });
  const q=curves[0][s.x];
  glow(q.x,q.y,12,fine,.6);mark(q.x,q.y,0,3);
}

function block(d,s,p,f,info,zoom,add) {
  const {c,circle,glow,line,text,mark,path}=d;
  const {width:w,height:h,yaw,pitch}=info;
  const {x:bx,y:by,z:bz,a}=focus(s,p),g=s.fine,b=s.b;
  const top=h<220?23:34, wide=w>h*1.12;
  const bw=wide?w*.6:w,bh=wide?h-top:(h-top)*.6;
  const alpha=.58+yaw,beta=clamp(.39+pitch,-1.5,1.5);
  const co=Math.cos(alpha),si=Math.sin(alpha),up=Math.cos(beta),down=Math.sin(beta);
  const width=Math.abs(co)+Math.abs(si),height=width*Math.abs(down)+Math.abs(up);
  const scale=Math.min(bw*.86/width,bh*.89/height)*zoom;
  const step=scale/(b-.2),r=clamp(step*.16,1.7,19);
  const x0=bx*b,y0=by*b,z0=bz*b;
  const fz=clamp(zoom-1);
  const P=(x,y,z)=>{
    const i=x-lerp((b-1)/2,s.x-x0,fz),j=y-lerp((b-1)/2,s.y-y0,fz);
    const k=z-lerp((b-1)/2,p.layer-z0,fz),D=si*i+co*j;
    return {x:bw*.5+step*(co*i-si*j),y:top+bh*.5+step*(down*D-up*k),d:(up*D+down*k)/b};
  };
  const points=[];
  let extent=f.max;
  for(let z=0;z<b;z++)for(let y=0;y<b;y++)for(let x=0;x<b;x++){
    const q=P(x,y,z),i=index(g,x0+x,y0+y,z0+z);
    const angle=phase(g,i);
    extent=Math.max(extent,Math.abs(angle));
    points.push({...q,i,angle,x0:x,y0:y,z0:z,plane:z+z0===p.layer});
  }
  points.sort((u,v)=>u.d-v.d);
  c.save();c.beginPath();c.rect(0,top,bw,bh);c.clip();
  glow(bw*.5,top+bh*.5,Math.min(bw,bh)*.62,'#215395',.33);
  const plane=(x,y)=>P(x,y,p.layer-z0);
  const f0=-.32,f1=b-.68;
  path([plane(f0,f0),plane(f1,f0),plane(f1,f1),plane(f0,f1),plane(f0,f0)],
    '#78bfe967',1,'#65c6f30f');
  for(const q of points) {
    const x=q.x0,y=q.y0,z=q.z0;
    for(let v=0;v<3;v++){
      if([x,y,z][v]===b-1)continue;
      const next=P(x+(v===0),y+(v===1),z+(v===2)),k=g.k[3*q.i+v]/s.k0;
      const highlighted=q.plane&&v<2;
      c.globalAlpha=clamp((highlighted?.67:.29)*k*(1+.56*q.d));
      line(q,next,highlighted?'#9addff':'#6a9dd7',Math.max(.5,k*(highlighted?1.5:.86)));
    }
    c.globalAlpha=1;
  }
  for(const q of points){
    const col=tint(q.angle/extent),focus=q.plane&&x0+q.x0===s.x&&y0+q.y0===s.y;
    const rad=r*(1+q.d*.17)*(q.plane?1.24:.88);
    if(q.plane&&q.x>=0&&q.x<=bw&&q.y>=top&&q.y<=top+bh)add(q,x0+q.x0,y0+q.y0);
    c.globalAlpha=q.plane?1:clamp(.60+.32*q.d);
    glow(q.x,q.y,rad*3.6,col,focus?.94:.41);
    if(rad>=3.2) {
      circle(q.x,q.y,rad,'#031329',col,q.plane?1.45:.85);
      const end={x:q.x+rad*Math.sin(q.angle),y:q.y-rad*Math.cos(q.angle)};
      line(q,end,ink,1.3);circle(end.x,end.y,clamp(rad*.16,1.15,2.5),col);
      circle(q.x,q.y,1.1,ink);
    }else circle(q.x,q.y,rad,col);
  }
  c.globalAlpha=1;
  const selected=plane(s.x-x0,s.y-y0);
  circle(selected.x,selected.y,r*1.5+3,null,'#f2ffff',1.25);
  c.restore();

  // Calibrated sector, centred on zero, magnifies the small measured angles.
  // The innermost needles are all b³ fine hands. Outer markers show means.
  const dw=wide?w-bw:w,dh=wide?bh:h-top-bh;
  const cx=wide?bw+dw*.5:w*.5,cy=(wide?top:top+bh)+dh*.53;
  const rr=Math.min(dw*.44,dh*.62),cy0=cy+rr*.44;
  const aa=1.03;
  const get=(angle,radius)=>({x:cx+radius*Math.sin(angle*aa/extent),y:cy0-radius*Math.cos(angle*aa/extent)});
  const vs=[s.ref.r[a]>1e-15?phase(s.ref,a):null,phase(s.rigid,a),phase(s.series,a)];
  for(const v of vs)if(v!==null)extent=Math.max(extent,Math.abs(v));
  const arc=(radius,color,weight)=>{
    c.beginPath();c.arc(cx,cy0,radius,-Math.PI*.5-aa,-Math.PI*.5+aa);
    c.lineWidth=weight;c.strokeStyle=color;c.stroke();
  };
  const centre={x:cx,y:cy0};
  for(let j=0;j<=24;j++) {
    const v=(j/12-1)*extent;
    line(get(v,rr*(j%6?.96:.84)),get(v,rr),j%6?'#84bce850':'#87b7de');
  }
  arc(rr,'#82bbde7b',1);arc(rr*.8,'#6aafdf45',.85);
  line(centre,get(0,rr),'#a0c7e667');
  for(const q of points){
    const a=get(q.angle,rr*.74),color=tint(q.angle/extent);
    c.globalAlpha=clamp(9/(b*b),.09,.38);line(centre,a,color,1);
    c.globalAlpha=.68;circle(a.x,a.y,1.2,color);
  }
  c.globalAlpha=1;
  for(const i of [1,2,0]) {
    if(vs[i]===null)continue;
    const tip=get(vs[i],rr*[.80,.89,.99][i]);
    glow(tip.x,tip.y,14,pens[i],.5);line(centre,tip,pens[i],1.75);
    mark(tip.x,tip.y,i,i===2?4:3.2);
  }
  circle(cx,cy0,2.5,ink);
  const font=dw>230&&dh>140?12:10;
  if(rr>=54){
    for(const v of [-extent,extent]){
      const q=get(v,rr*.94);
      text(q.x,cy0-rr*.26,(v>0?'+':'')+v.toFixed(2),dim,font,'center',dw*.28,true);
    }
  }
  const infoText=b+'³  ·  R '+s.ref.r[a].toFixed(5);
  text(cx,Math.min(h-8,cy0+Math.min(24,.14*dh)),infoText,ink,font,'center',dw-10,true);
  if(dh>=123)text(cx,cy0-rr-16,'Phase · rad',dim,font,'center',dw-8);
}

function decay(d,s,info){
  const {width:w,height:h}=info;
  const {c,text,line,path,mark,glow}=d;
  const loss=s.mixed||s.alias,offset=loss?3:0,small=h<240||w<420;
  const left=w<340?38:55,right=w-(small?17:40),top=small?44:61,bottom=h-(small?23:40);
  const max=loss?Math.max(.0001,...s.trace.flatMap(x=>x.slice(3)))*1.1:1;
  const X=t=>left+(right-left)*t/end,Y=v=>bottom-(bottom-top)*v/max;
  const rate=v=>v!=null?v.toFixed(3)+'×':'';
  const label=loss?'Loss per hand':'Wave left';
  const numbers=loss?s.trace.at(-1).slice(3).map(x=>x.toFixed(4)):['1.000×',rate(s.out.rigidRatio),rate(s.out.seriesRatio)];
  legend(d,w,h,loss?['Hidden','Rigid','Kirchhoff']:angles,numbers);
  text(left,top-13,label,ink,small?10:12,'left',(right-left)*.48);
  text(right,top-13,s.archive?'◇  LP-092 D2':'Tick',dim,small?10:12,'right',(right-left)*.47);
  const bg=c.createLinearGradient(0,top,0,bottom);
  bg.addColorStop(0,'#0e2942');bg.addColorStop(1,'#081221');
  c.fillStyle=bg;c.fillRect(left,top,right-left,bottom-top);
  for(let i=0;i<=4;i++){
    const y=Y(i*max/4);
    line({x:left,y},{x:right,y},'#82a4cf2f');
    text(left-6,y,loss?(i*max/4).toFixed(max<.1?3:2):i*25+'%',dim,10,'right',left-9,true);
  }
  for(let i=0;i<=6;i++){
    if(i%2&&w<365)continue;
    const x=X(end*i/6);
    line({x,y:top},{x,y:bottom},'#6894c423');
    text(x,bottom+14,String(end*i/6),dim,10,'center',35,true);
  }
  for(const [t,kind] of s.jumps){
    const x=X(t);
    line({x,y:top},{x,y:bottom},kind==='refold'?fine+'60':rigid+'60');
  }
  for(const i of [2,1,0]){
    const pts=s.trace.map((row,j)=>({x:X(j),y:Y(row[i+offset])}));
    const last=pts.at(-1);
    path(pts,pens[i]+'13',10);path(pts,pens[i]+'21',5);
    if(i===1)c.setLineDash([5,4]);
    path(pts,pens[i],1.9);c.setLineDash([]);
    glow(last.x,last.y,18,pens[i],.5);mark(last.x,last.y,i,i===2?4.5:3.25);
  }
  if(s.archive){
    const x=X(s.archive.tick),time=s.archive.tick*dt;
    c.setLineDash([2,4]);line({x,y:top},{x,y:bottom},'#b1cfea80');c.setLineDash([]);
    s.archive.rates.forEach((rate,i)=>{
      const y=Y(Math.exp(-time*rate));
      path([{x,y:y-5},{x:x+5,y},{x,y:y+5},{x:x-5,y},{x,y:y-5}],pens[i],1.5);
    });
  }
}

export function renderer(canvas) {
  const c=canvas.getContext('2d',{alpha:false}),d=brush(c);
  let targets=[];
  const add=(q,x,y)=>targets.push({x:q.x,y:q.y,col:x,row:y});
  return {
    draw(s,p,info){
      targets=[];
      const {width:w,height:h,view,zoom}=info;
      const scale=pixels(canvas,info);
      c.setTransform(scale,0,0,scale,0,0);c.lineJoin='round';c.lineCap='round';
      c.fillStyle='#040b14';c.fillRect(0,0,w,h);
      if(view==='decay'){decay(d,s,info);return;}
      const f=frame(s,p);
      d.glow(w*.47,h*.45,Math.min(w*.76,h*.99),'#0d3252',.52);
      if(view==='block'||zoom>=2.3) {
        const {a}=focus(s,p);
        const labels=[s.ref,s.rigid,s.series].map(g=>phase(g,a).toFixed(3)+' rad');
        if(s.ref.r[a]<=1e-15)labels[0]='—';
        legend(d,w,h,['Mean','Rigid','Kirchhoff'],labels);
        block(d,s,p,f,info,view==='block'?zoom:zoom/2.3,add);
        return;
      }
      const wave=s.mixed||s.alias?[]:s.trace.at(-1).slice(0,3).map(v=>Math.abs(v)<.0005?'≈0%':(100*v).toFixed(1)+'%');
      legend(d,w,h,angles,wave);
      const top=h<220?20:31;
      const cut=h*.74;
      sheet(d,s,p,f,info,top,cut,add);
      section(d,s,f,w,h,cut,add);
    },
    pick(u,v,info) {
      if(!targets.length)return null;
      const x=u*info.width,y=v*info.height;
      let best=null,dist=Infinity;
      for(const q of targets){
        const delta=(x-q.x)**2+(y-q.y)**2;
        if(delta<=dist){dist=delta;best=q;}
      }
      return {x:(best.col+.5)/L,y:(best.row+.5)/L};
    }
  };
}
