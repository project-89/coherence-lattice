import {clamp,mix,tau,resize,ground,chart,glow,dot,label,line,light,dim,ice,gold,grid,ink,lilac,paper,rose} from './shared.js';

// The source exposes a mean V3 for each spatial slice, not its vertices. Render
// volumes by cubed radii, with the same unit across both arms of every replay.
function volume(c,s,p,arm,{width:w,height:h,zoom=1,yaw=0,pitch=0}) {
  const narrow=w<.95*h,small=w<510||h<350;
  const angle=(narrow?Math.PI/2-Math.atan(.4*w/h):-Math.atan(.48*h/w))+yaw;
  const tilt=clamp(.39+pitch,-1.25,1.25);
  const ux=Math.cos(angle),uy=Math.sin(angle),st=Math.sin(tilt),ct=Math.cos(tilt);
  const a=.42*Math.hypot((narrow?.35:.97)*w,(narrow?.92:.34)*h)*zoom;
  const radius=.0305*Math.min(w,h)*zoom;
  const x0=.5*w,y0=.48*h;
  const cast=(u,v)=>[x0+ux*u-uy*v,y0+uy*u+ux*v];
  const N=56,points=[],centres=[];
  for(let i=0;i<40;i++){
    const x=(2*i/39-1)*a*ct,r=radius*Math.cbrt(arm.volume[i]);
    centres.push(cast(x,0));
    points.push(Array.from({length:N},(_,j)=>{
      const t=tau*j/N+.039*s.t;
      return [...cast(x+r*st*Math.sin(t),r*Math.cos(t)),Math.sin(t)];
    }));
  }
  const live=p.arm==='live',tint=live?ice:lilac;
  const aperture=.57*Math.min(w,h);
  glow(c,x0,y0,aperture,live?'#125da758':'#605ac14b');
  line(c,[cast(-a*1.12,0),cast(a*1.12,0)],tint+'55',.7);

  // Sweep the far and near arcs separately. Slice annotations deliberately
  // use a different colour from the epoch marker below.
  c.save();
  c.globalCompositeOperation='lighter';
  for(let face=0;face<2;face++){
    for(let k=0;k<40;k++){
      const i=st>0?39-k:k;
      const sel=i===s.slice,ring=points[i],next=points[i+1];
      const rim=new Path2D(),mesh=new Path2D(),wire=new Path2D();
      for(let j=0;j<N;j++){
        const m=(j+1)%N;
        const [x,y,z]=ring[j],[xx,yy,zz]=ring[m];
        if((z+zz>0)!==!!face)continue;
        rim.moveTo(x,y);rim.lineTo(xx,yy);
        if(!next)continue;
        const [x2,y2]=next[j];
        wire.moveTo(x,y);wire.lineTo(x2,y2);
        mesh.moveTo(x,y);
        const dest=(i+j)%2?next[m]:next[(j+N-1)%N];
        mesh.lineTo(dest[0],dest[1]);
      }
      const glowWeight=face?1:.32;
      const col=sel?gold:live?(i%5?ice:'#abb6ff'):(i%5?lilac:'#a2def7');
      c.strokeStyle=col;
      c.globalAlpha=glowWeight*.092;c.lineWidth=.72;c.stroke(mesh);
      c.globalAlpha=glowWeight*.24;c.lineWidth=.7;c.stroke(wire);
      c.globalAlpha=glowWeight*(sel?.16:.049);c.lineWidth=sel?11:5.2;c.stroke(rim);
      c.globalAlpha=glowWeight*(sel?.51:.14);c.lineWidth=sel?4:2.15;c.stroke(rim);
      c.globalAlpha=glowWeight*(sel?1:.62);c.lineWidth=sel?1.8:.9;c.stroke(rim);
      for(let j=0;j<N;j++){
        const [x,y,z]=ring[j];
        if((z>0)!==!!face)continue;
        c.globalAlpha=glowWeight*(sel?1:.61);
        dot(c,x,y,(sel?1.6:.75)*(small?.84:1),col);
      }
    }
  }
  c.restore();
  const selected=points[s.slice];
  for(const q of [selected.reduce((a,b)=>a[0]<b[0]?a:b),selected.reduce((a,b)=>a[0]>b[0]?a:b)])
    light(c,q[0],q[1],small?2.3:3.2,gold);
  const fs=small?10:12,edge=small?16:28;
  label(c,edge,edge,live?'Adaptive · late mean':'Frozen start · late mean',tint,fs,'left');
  label(c,w-edge,edge,'Slice '+(s.slice+1)+' / 40',gold,fs,'right');
  // A separate strip exposes the actual moving archive cursor. It plots the
  // maximum vertex fraction by epoch, unrelated to the selected slice index.
  const x=i=>mix(edge,w-edge,i/84),y=v=>h-edge-12-(small?17:32)*clamp(2*v);
  const path=arm.epochs.map((v,i)=>[x(i),y(v[3])]);
  c.fillStyle='#a2d2ff0c';c.fillRect(x(56),y(.5),x(84)-x(56),y(0)-y(.5));
  line(c,path,grid,1.4);
  line(c,path.slice(0,s.t+1),tint,1.45);
  const [xx,yy]=path[s.t];light(c,xx,yy,2.5,tint);
  label(c,edge,h-edge+3,'Epoch '+s.t+'   ·   vertex share '+(100*arm.epochs[s.t][3]).toFixed(1)+'%',dim,fs,'left');
  label(c,w-edge,h-edge+3,'Late mean',dim,fs,'right');
  return (xx,yy)=>{
    const x=xx*w,y=yy*h;
    // Include centres so a touch inside the tube also selects the slice.
    let best=Infinity,sel=0;
    for(let i=0;i<40;i++){
      const [ax,ay]=centres[i];
      const dx=x-ax,dy=y-ay;
      let d=Math.hypot(dx,dy)*.65+Math.abs(dx*ux+dy*uy);
      for(const [px,py,z] of points[i])d=Math.min(d,Math.hypot(px-x,py-y)+1-z);
      if(d<best){best=d;sel=i;}
    }
    return {x:sel/39,y:.5};
  };
}

const name={Phase_A:'Phase A',Phase_B:'Phase B',Uniform:'Uniform',Coh57:'5 / 7'};
const arms={live:['Adaptive',ice],control:['Fixed pair',gold],frozen:['Frozen start',lilac]};
function flow(c,s,p,data,{width:w,height:h}) {
  const {x,y,x1,y0,fs}=chart(c,w,h,{xMax:6,yMin:-.25,yMax:.75,xTicks:[0,1,2,3,4,5,6],yTicks:[-.2,0,.2,.4,.6],
    xtitle:'Curvature parameter κ₀',ytitle:'Anisotropy Δ'});
  const [a,b]=data.controlParameters;
  const r=Math.min(w,h)<350?8:12;
  dot(c,x(a),y(b),r,gold,1.3);
  label(c,x1,y0-(fs===10?17:27),'○ Fixed pair',gold,fs,'right');
  const heads=[];
  for(let i=0;i<data.runs.length;i++){
    const run=data.runs[i],chosen=i===s.index;
    const path=run[p.arm].epochs.map(([u,v])=>[x(4*u-v),y((v-u)*.5)]);
    const col=chosen?arms[p.arm][1]:'#8596be';
    line(c,path,col+'33');
    line(c,path.slice(0,s.t+1),col+(chosen?'ff':'9c'),chosen?2.15:1);
    const [sx,sy]=path[0],[xx,yy]=path[s.t];
    if(!run.rep){
      if(run.start==='Coh57')label(c,sx-11,sy,name.Coh57,dim,fs,'right');
      else label(c,sx,sy+(run.start==='Phase_B'?-18:17),name[run.start],dim,fs);
    }
    dot(c,sx,sy,3,col,1.1);
    if(!chosen)dot(c,xx,yy,2.4,col);
    heads.push([xx,yy]);
  }
  light(c,...heads[s.index],3.5,arms[p.arm][1]);
  return (px,py)=>{
    const dist=heads.map(([ax,ay])=>(ax-w*px)**2+(ay-h*py)**2);
    return {x:dist.indexOf(Math.min(...dist))/7,y:.5};
  };
}

function scores(c,s,data,{width:w,height:h}) {
  const small=w<490||h<320,fs=small?10:12,left=small?80:122,right=w-(small?22:50);
  const top=small?37:64,height=(h-2*top)/8,y=i=>top+height*(i+.5),x=u=>mix(left,right,u);
  const gap=Math.min(7,.29*height);
  Object.values(arms).forEach(([key,col],i)=>label(c,.5*w+(i-1)*Math.min(150,.3*w),top*.44,key,col,fs));
  const xl=x(.94);
  line(c,[[xl,top],[xl,y(7.5)]],dim,1.2);
  for(const tick of [0,.25,.5,.75,1]){
    line(c,[[x(tick),top],[x(tick),y(7.5)]],grid);
    label(c,x(tick),y(7.5)+fs,tick.toString(),dim,fs);
  }
  for(let i=0;i<data.runs.length;i++) {
    const row=data.runs[i],selected=i===s.index;
    if(selected){
      c.fillStyle='#88e3ff20';c.fillRect(left-6,y(i-.5),right-left+12,height);
    }
    label(c,left-11,y(i),name[row.start]+' · '+(row.rep+1),selected?paper:dim,fs,'right');
    Object.entries(arms).forEach(([arm,[,col]],j)=>{
      const q=row[arm],xx=x(q.score),yy=y(i)+(j-1)*gap;
      line(c,[[left,yy],[xx,yy]],col+(selected?'96':'57'),Math.min(gap/2,3));
      const r=Math.min(gap*.46,3.2);
      dot(c,xx,yy,r+1,ink);
      dot(c,xx,yy,r,col);
      if(q.phase==='PHASE_B'){
        for(const sign of [-1,1])line(c,[[xx-r-1,yy+sign*(r+1)],[xx+r+1,yy-sign*(r+1)]],rose,2);
      }
    });
  }
  label(c,left+(right-left)*.48,h-top*.28,'Late R²    ·    line at 0.94',dim,fs);
  label(c,small?8:13,h-top*.28,'× collapsed',rose,fs,'left');
  return (xx,yy)=>({x:clamp(Math.floor((yy*h-top)/height),0,7)/7,y:.5});
}

export function sliceRenderer(canvas,data) {
  const c=canvas.getContext('2d');
  let pick;
  return {
    draw(s,p,info){
      resize(c,info);
      ground(c,info.width,info.height,s.seed);
      pick=info.view==='volume'?volume(c,s,p,data.runs[s.index][p.arm],info)
        :info.view==='flow'?flow(c,s,p,data,info):scores(c,s,data,info);
    },
    pick(x,y){return pick?.(x,y)??null;}
  };
}
