import {N,TAU,clamp,nameOf} from './garden.js';
import {sun,rain,mint,lilac,moon,faint,deep,ink,glow,dot,bead,circle,path,label,
  polar,stroke,scale,cubic,along,lens,softPath,mix} from './ink.js';

function gate(c,x,y,r,color,amp,firing) {
  glow(c,x,y,r*3.4,color,.14+.45*amp,1.6);
  const strength=clamp(amp,0,1);
  c.save(); c.translate(x,y);
  for(let j=0;j<23;j++){
    c.beginPath();
    const t=j/22;
    c.ellipse(0,0,(.1+t*.92)*r,(1.23+.17*Math.cos(t*Math.PI))*r,(t-.5)*(.54+.72*strength),0,TAU);
    stroke(c,color,.09+.12*t,.62);
  }
  c.restore();
  dot(c,x,y,r*.79,deep,.91);
  circle(c,x,y,r*.77,color,.68,1);
  scale(c,x,y,r*1.05,32,4,color,0,.12);
  const e=Math.max(.09,strength);
  circle(c,x,y,r*.62,color,.73,1.8,-Math.PI/2,TAU*e-Math.PI/2);
  bead(c,x,y,Math.max(2,r*(.13+.24*strength)),color,firing ? 1 : .55);
}

function bondFan(c,x,y,r,g,side,port,time,active,narrow) {
  const K=side<0 ? g.left : g.right, color=side<0 ? sun : rain;
  const xSide=port-x, center=port-side*r*.18;
  const count=narrow ? 2 : 4;
  for(let i=0;i<N;i++) {
    const a=TAU*i/N, phase=g.theta[i];
    const k=clamp(K[i]/2), upper=Math.cos(a)>=0 ? -1 : 1;
    const bend=upper*(.48+Math.abs(Math.cos(a))*.78+.2*Math.sin(phase));
    const dst=polar(x,y,r*.95,a);
    const start=[center,y+upper*r*.13*(1+.45*Math.cos(phase))];
    for(let j=0;j<count;j++){
      const offset=(j-(count-1)*.5)*r*.058;
      const q=[x+xSide*.78,y+r*bend*.7+offset];
      const u=[x+xSide*.51,y+r*bend*1.29-offset];
      cubic(c,start,q,u,dst);
      const intensity=.07+k*.15;
      stroke(c,color,j===0 ? intensity : intensity*.44, j===0 ? .6+1.8*k : .62);
      if(j===0 && !narrow) stroke(c,color,.027+k*.046,2+k*5.5);
      if(j===0 && (i%2===0 || active)) {
        const t=(time*(.14+.14*k)+i*.61803398875)%1;
        const b=along(start,q,u,dst,active ? 1-t : t);
        dot(c,...b,.52+r*(.003+k*.004),color,.22+.55*k);
      }
    }
  }
}

// One petal per site. Radius follows ring coupling. Its curl and its
// short luminous hand follow that site's phase, independent of the camera.
export function bloom(c,x,y,r,g,choice=0,selected=-1,small=false) {
  const col=choice===0 ? mint : choice<0 ? sun : rain;
  glow(c,x,y,r*1.54,col,.21);
  dot(c,x,y,r*1.03,deep,.91);
  glow(c,x,y,r*1.18,mint,.15);
  circle(c,x,y,r*1.04,col,.42,.63);
  scale(c,x,y,r*1.055,N*4,4,col,0,.049);
  c.save(); c.globalCompositeOperation='lighter';
  const vertices=[];
  for(let i=0;i<N;i++){
    const a=TAU*i/N, phase=g.theta[i], k=g.ring[i]/4;
    const spin=Math.sin(phase), light=(1+Math.cos(phase))*.5;
    const torque=.36*spin;
    const tone=g.left[i] > g.right[i]+.002 ? sun : g.right[i] > g.left[i]+.002 ? rain : i%2 ? mint : lilac;
    const end=polar(x,y,r*(.73+.245*k),a);
    const start=polar(x,y,r*.15,a+torque);
    const u=polar(x,y,r*.52,a-.04+torque);
    const v=polar(x,y,r*.65,a+.24*spin);
    const span=small ? 4 : 8;
    for(let j=0;j<=span;j++){
      const f=j/span-.5;
      const q=polar(x,y,r*(.29+f*.17),a+torque+f*.63);
      const b=polar(x,y,r*(.81-f*.14),a+spin*.36+f*.44);
      cubic(c,start,q,b,end);
      stroke(c,tone,.034+(light*.09+k*.045),j%span===0 ? 1.04 : .55);
    }
    cubic(c,start,u,v,end);
    stroke(c,tone,.19+.38*light,1+.66*k);
    const prev=polar(x,y,r*.97,a);
    const next=polar(x,y,r*.97,a+TAU/N);
    path(c,[prev,next],col,.37+k*.32,.45+k*1.58);
    path(c,[end,prev],tone,.61,.6);
    const size=Math.max(1.4,r*.024);
    lens(c,...end,1.75*size,phase,tone);
    bead(c,...end,size*(.57+.45*light),tone);
    if(i===selected) circle(c,...end,size*2.7,moon,.95);
    vertices.push(polar(x,y,r*(.31+.105*spin),a));
  }
  path(c,[...vertices,vertices[0]],col,.51,.82);
  circle(c,x,y,r*.245,col,.29);
  c.restore();
  // Live rotor directions, drawn on a second, common unit circle.
  circle(c,x,y,r*.18,mint,.69,.65);
  for(const a of g.theta) dot(c,...polar(x,y,r*.18,a),Math.max(.68,r*.005),moon,.79);
  bead(c,x,y,Math.max(2.1,r*.037),col);
}

function weather(c,x,y,r,p) {
  const spread=p.reader==='turn'?p.angle*Math.PI/360:0;
  const R=r*1.16, size=clamp(r*.055,4.8,11);
  const direction=p.cue==='sr'?1:-1;
  if(spread>.14) {
    circle(c,x,y,R,moon,.64,1,-Math.PI/2-spread,-Math.PI/2+spread);
    const top=y-R;
    path(c,[[x-direction*size*.58,top-size*.42],[x+direction*size*.12,top],
      [x-direction*size*.58,top+size*.42]],moon,.96,1.3);
  }
  for(const side of [-1,1]) {
    const [a,b]=polar(x,y,R+(spread<.09?direction*side*size:0),spread*side);
    const tone=side<0?sun:rain;
    glow(c,a,b,size*2.6,tone,.47);
    dot(c,a,b,size*.88,deep,.93);
    if(side<0) {
      for(let i=0;i<8;i++){
        const ang=TAU*i/8;
        path(c,[polar(a,b,size*.67,ang),polar(a,b,size*.96,ang)],tone,.92,1.14);
      }
      dot(c,a,b,size*.44,tone);
    } else {
      c.beginPath();c.moveTo(a,b-size);
      c.bezierCurveTo(a+size*.76,b,a+size*.83,b+size*.76,a,b+size*.76);
      c.bezierCurveTo(a-size*.83,b+size*.76,a-size*.76,b,a,b-size);
      c.fillStyle=tone;c.fill();
    }
  }
}

export function plant(c,w,h,s,p,info) {
  const g=s.body, x=w*.5, y=h*.48;
  const r=Math.min(w*.227,h*.33), far=.379*w;
  const font=clamp(w*.019,10,14), narrow=w<480;
  const choice=s.mode==='probe' ? s.last.choice : 0;
  const teach=s.mode==='teach' ? s.side : 0;
  const time=info.reduce ? 0 : s.t/24;
  glow(c,x,y,Math.max(far*.97,r*1.4),'#124968',.33,.61);
  c.save(); c.globalCompositeOperation='lighter';
  for(const side of [-1,1]){
    const port=x+side*far;
    bondFan(c,x,y,r,g,side,port,time,side===choice,narrow);
  }
  c.restore();
  for(const side of [-1,1]) {
    const color=side<0 ? sun : rain;
    const port=x+side*far;
    const K=side<0 ? g.left : g.right;
    const strength=K.reduce((s,k)=>s+k,0)/(4*N);
    const flow=Math.max(0,side*g.flow);
    const a=side===teach ? .62 : Math.max(strength,flow);
    gate(c,port,y,r*.232,color,a,flow>.05);
    const tx=side===choice ? flow>.05?'OPEN':'LAST' : side===teach ? 'TAUGHT' : '';
    label(c,side<0 ? 'LEFT' : 'RIGHT',port,y+r*.49,color,font, 'center',600);
    if(tx)label(c,tx,port,y+r*.49+font*1.45,moon,font-1);
  }
  bloom(c,x,y,r,g,choice||teach,s.selected,narrow);
  weather(c,x,y,r,p);
  const footer=s.mode==='probe' ? choice ? 'Water released' : 'Hold · neither gate' :
    s.mode==='teach' ? 'Lesson received' : s.mode==='quiet' ? 'Silence' :
    g.origin==='pulse' ? 'Incoming phases' : g.origin==='garden' ? 'Restored garden' :
    p.cue==='sr' ? 'Sun → Rain' : 'Rain → Sun';
  label(c,footer,x,y+r*1.34,moon,font);
}

export function butterfly(c,w,h,g,selected) {
  const x0=w*.074,x1=w-x0,y=h*.49,H=h*.33;
  const dx=(x1-x0)/N, f=clamp(w*.019,10,14);
  const x=i=>x0+dx*(i+.5);
  for(let k=-4;k<=4;k++){
    const yy=y+k*H/4;
    path(c,[[x0,yy],[x1,yy]],faint,k===0?.74:.24,.7);
    if(k%2===0) label(c,''+Math.abs(k),x0-10,yy,faint,f-1,'right');
  }
  for(const side of [-1,1]) {
    const k=side<0?g.left:g.right, color=side<0?sun:rain;
    const pts=k.map((v,i)=>[x(i),y+side*H*v/4]);
    for(let i=0;i<N;i++){
      const a=x(i);
      const yy=pts[i][1];
      path(c,[[a,y],[a,yy]],color,i===selected?.76:.29,dx*.53);
      dot(c,a,yy,Math.min(3,dx*.18),moon,.97);
    }
    softPath(c,pts,color,1.24);
    label(c,side<0?'Left links':'Right links',x0,y+side*(H+f*1.8),color,f,'left');
    if(selected>=0) label(c,'#'+(selected+1)+'   '+k[selected].toFixed(3),x1,y+side*(H+f*1.8),moon,f,'right');
  }
  if(selected>=0) path(c,[[x(selected),y-H],[x(selected),y+H]],moon,.52,.82);
}

export function twins(c,w,h,s,info) {
  const gap=w*.234, x=w*.5,y=h*.467, r=Math.min(.181*w,.316*h), f=clamp(.02*w,10,14);
  const t=info.reduce ? 0 : s.t/24;
  for(const side of [-1,1]) {
    const view=side<0 ? s.a : s.b, xp=x+side*gap, {choice,score}=view.read;
    const color=choice<0 ? sun : choice>0 ? rain : mint;
    glow(c,xp,y,gap*1.62,color,.12);
    // Equal feed lines carry the common cue to each trial.
    for(let j=-8;j<=8;j++){
      const a=[x,y], v=[xp,y];
      const u=[x+side*gap*.16,y+j*r*.105], q=[xp,y+j*r*.08];
      cubic(c,a,u,q,v);
      stroke(c,mint,.14,1);
      dot(c,...along(a,u,q,v,(t*.3+(j+8)/17)%1),1,mint,.7);
    }
    bloom(c,xp,y,r,view.g,choice,-1,w<600);
    const length=r*clamp(2.7*Math.abs(score),0,1);
    const yy=y+r*1.27;
    path(c,[[xp-r,yy],[xp+r,yy]],faint,.57);
    const ex=xp+Math.sign(score)*length;
    path(c,[[xp,yy],[ex,yy]],color,.91,2.5);
    dot(c,xp,yy,1.7,faint);
    bead(c,ex,yy,2.5,color);
    label(c,(side<0 ? 'A' : 'B')+'  ·  '+nameOf(choice),xp,yy+f*1.62,color,f);
  }
  bead(c,x,y,clamp(r*.036,2.7,6),mint);
}

export function contrasts(c,w,h,s) {
  const x0=.1*w,x1=.9*w,y=h*.48,H=h*.313, f=clamp(w*.019,10,14);
  const x=i=>mix(x0,x1,i/(N-1));
  const lines=[s.a,s.b].map(({g,read})=>g.left.map((k,i)=>(g.right[i]-k)*Math.cos(read.theta[i])));
  const magnitude=Math.ceil(Math.max(1,...lines.flat().map(Math.abs)));
  for(let k=-1;k<=1;k++){
    const yy=y+H*k;
    path(c,[[x0,yy],[x1,yy]],faint,k===0?.79:.32);
    label(c,String(-k*magnitude),x0-8,yy,faint,f-1,'right');
  }
  for(let i=0;i<N;i++) path(c,[[x(i),y-H],[x(i),y+H]],faint,i%4===0?.24:.08);
  for(let j=0;j<2;j++){
    const color=j ? lilac : mint;
    const pts=lines[j].map((v,i)=>[x(i),y-v*H/magnitude]);
    softPath(c,pts,color);
    for(const p of pts)dot(c,...p,w<500 ? 1.64 : 2.45,moon,.84);
    label(c,j?'B':'A',x0+j*2.5*f,y-H-1.6*f,color,f);
  }
  label(c,'Pull at each site',w/2,y+H+2.2*f,faint,f);
}

export function probeMap(c,w,h,s,p,best) {
  const f=clamp(w*.02,10,14);
  const x=angle=>w*(.5+.4*angle/90);
  const change=arm=>arm.read.score-arm.read.quiet;
  const limit=Math.ceil(4*Math.max(.25,Math.abs(change(s.a)),Math.abs(change(s.b)),
    ...s.bank.flatMap(v=>[Math.abs(v.a)+p.radius,Math.abs(v.b)+p.radius])))/4;
  const y=v=>h*(.47-.29*v/limit);
  const current=x(s.angle),selected=x(best.angle);
  for(const v of [-limit,0,limit]){
    path(c,[[x(-90),y(v)],[x(90),y(v)]],faint,v===0?.56:.21);
    label(c,String(v),x(-90)-5,y(v),faint,f-1,'right');
  }
  for(const v of s.bank){
    const at=x(v.angle);
    path(c,[[at,y(-limit)],[at,y(limit)]],faint,.17,.6);
    if(v.angle%45===0)label(c,String(v.angle)+'°',at,y(-limit)+1.6*f,faint,f-1);
  }
  glow(c,selected,y((best.a+best.b)/2),h*.39,mint,.09);
  path(c,[[selected,y(best.a)],[selected,y(best.b)]],moon,.57,1.48);
  for(const [k,color] of [['a',mint],['b',lilac]]) {
    const pts=s.bank.map(v=>[x(v.angle),y(v[k])]);
    c.beginPath();
    for(const v of s.bank)c.lineTo(x(v.angle),y(v[k]+p.radius));
    for(const v of [...s.bank].reverse())c.lineTo(x(v.angle),y(v[k]-p.radius));
    c.closePath();c.fillStyle=ink(color,.13);c.fill();
    softPath(c,pts,color,1.43);
    for(const [px,py] of pts)dot(c,px,py,1.81,color);
    circle(c,selected,y(best[k]),5,moon,.85,1.15);
    const score=y(change(s[k]));
    c.save(); c.setLineDash([3,3]);
    path(c,[[current,y(0)],[current,score]],color,.78);c.restore();
    bead(c,current,score,3.4,color);
  }
  label(c,'A',x(-90),h*.074,mint,f+2);
  label(c,'B',x(-90)+f*2.1,h*.074,lilac,f+2);
  label(c,'Survey at '+s.surveyTime,x(90),h*.074,faint,f,'right');
  label(c,'Rain first',x(-90),h*.927,rain,f,'left');
  label(c,'Sun first',x(90),h*.927,sun,f,'right');
}
