import {audioContext} from '../common.js';
import {surface,clock,ice,gold,blue,chalk,grid} from './observatory.js';
import {deg,tau,spring,globe,spin,ring,ringStep,ringMeasures,comparison,makePair,pairStep} from './first-models.js';

const root=document.querySelector('.pj-instrument'),kind=root.dataset.kind;
const $=s=>root.querySelector(s);
const presets=JSON.parse($('.pj-presets').textContent);
const inputs=[...root.querySelectorAll('input')];
const play=$('[data-play]'), action=$('[data-action]'),compare=$('[data-compare]');
const canvas=$('canvas'),view=surface(canvas);
const {ctx,backdrop,circle,star,glow,text,path,line,arrow,dial,hand}=view;
const sin=Math.sin,cos=Math.cos;
const n=(v,precision=2)=>(Math.abs(v)<.5*10**-precision?0:v).toFixed(precision);
const angle=a=>n(a/deg,0)+'°';
const primary=$('[data-primary]'),secondary=$('[data-secondary]');
function report(a,b){primary.textContent=a;secondary.textContent=b;}
let v,t=0,model,reverse=false,adaptive=true,player;
function controls(){
  inputs.forEach((el,i)=>{
    el.value=v[i];
    const unit=el.dataset.unit;
    el.previousElementSibling.value=Number(el.value)+(unit==='°'?'':' ')+unit;
  });
}
function initialise(){
  t=0;
  if(kind==='order') model=ring(v);
  if(kind==='primitive') model=makePair(v);
  if(compare) compare.textContent=adaptive?'Use fixed control':'Restore living links';
  if(kind==='rotation') action.textContent=reverse?'Apply z first':'Reverse the order';
  controls();
}
function load(index){
  v=presets[index].slice();reverse=false;adaptive=true;
  initialise();
  player?.set(false);draw();
}
function advance(dt){
  t+=dt;
  if(kind==='geometry'||kind==='rotation'){
    const j=kind==='geometry'?1:0,limit=j?360:720;
    v[j]+=dt*(j?34:57);
    if(v[j]>=limit){v[j]=limit;player.set(false);}
    controls();
  }
  if(kind==='order'||kind==='primitive'){
    const step=kind==='order'?ringStep:pairStep;
    const count=Math.ceil(dt/.01);
    for(let i=0;i<count;i++) step(model,dt/count,adaptive);
  }
}

function drawSpring(w,h){
  const s=spring(v,t),r=Math.min(h*.185,w*.128),x=w*.21,y=h*.69;
  const amp=r*v[2]/25, y0=h*.205, left=w*.065,rest=w*.36,bob=rest+s.x/25*w*.165;
  const pendulum=w*.81,L=h*.224,a=.20*s.x/25;
  const px=pendulum+L*sin(a),py=20+L*cos(a);
  line(left,y0-24,left,y0+24,chalk,2);
  line(left,y0+25,w*.60,y0+25);
  ctx.setLineDash([3,5]);line(rest,y0-29,rest,y0+25);line(pendulum,20,pendulum,20+L);ctx.setLineDash([]);
  path(u=>[left+(bob-left)*u,y0+13*sin(22*Math.PI*u)*Math.min(1,u*14,(1-u)*14)],ice,1.7,270);
  star(bob,y0,7+4*Math.sqrt(v[0]),ice);
  if(Math.abs(s.x)>.7) arrow(bob,y0-21,bob-(bob-rest)*v[1]/24,y0-21,gold);
  line(pendulum,20,px,py,gold,2);circle(pendulum,20,3,chalk,true);star(px,py,7);
  text('Spring',rest,h*.345,ice,13);text(`Pendulum · ${n(s.length)} m`,pendulum,h*.345,gold,12);
  dial(x,y,r);circle(x,y,amp,'#597f84');hand(x,y,amp,Math.PI/2-s.phase,ice);
  const start=x+r+17,end=w*.946;
  for(const offset of [-1,0,1]) line(start,y+offset*r,end,y+offset*r,offset?'#244358':grid);
  const span=4.5;
  for(let i=0;i<=4;i++){
    const X=start+i*(end-start)/span;
    line(X,y-r,X,y+r,'#244358');text(i===0?'Now':`−${i}s`,X,y+r+23,'#b6cad4',11);
  }
  const yy=y-amp*cos(s.phase);
  ctx.setLineDash([3,5]);line(x+amp*sin(s.phase),yy,start,yy,ice);ctx.setLineDash([]);
  for(let i=0;i<3;i++) path(u=>[start+(end-start)*u,y-amp*cos(s.phase-span*u*s.omega)],i===2?ice:'#58d3fa18',8-3*i,300);
  star(start,yy,4);
  report(`One beat · ${n(s.period)} s`,`${n(s.omega/tau)} Hz   ·   position ${n(s.x,1)} cm   ·   speed ${n(Math.abs(s.speed),1)} cm/s`);
}

function drawRing(w,h){
  const {n:N,k,phase}=model,m=ringMeasures(model);
  const a=w/2,b=h/2,r=Math.min(h*.39,w*.385);
  const point=i=>[a+r*sin(tau*i/N),b-r*cos(tau*i/N)];
  for(let i=0;i<4;i++)circle(a,b,r*(.18+i*.17),'#294458');
  for(let i=0;i<N;i++){
    const [x,y]=point(i),[X,Y]=point(i+1);
    const v=Math.min(k[i],4);
    line(x,y,X,Y,'#193148',6);
    ctx.globalAlpha=.15+.85*Math.min(1,v*.85);
    line(x,y,X,Y,ice,1+1.5*v);ctx.globalAlpha=1;
  }
  for(let i=0;i<N;i++){
    const [x,y]=point(i);
    circle(x,y,r*.121,'#0a2434',true);circle(x,y,r*.121,grid);
    hand(x,y,r*.105,phase[i],i===0?gold:ice);
    ctx.globalAlpha=.36;line(a,b,a+r*.56*cos(phase[i]),b-r*.56*sin(phase[i]),ice);ctx.globalAlpha=1;
  }
  arrow(a,b,a+r*.56*m.x,b-r*.56*m.y,gold,3);star(a+r*.56*m.x,b-r*.56*m.y,4);
  text(`Mean  ${n(m.order)}`,a,b+r*.69,gold,13);
  if(w>640){
    text('Neighbours',w*.15,b-21,chalk);text(n(m.local),w*.15,b+9,ice,24);
    text('Effective axes',w*.85,b-21,chalk);text(n(m.pr),w*.85,b+9,ice,24);
  }
  report(`${adaptive?'Living':'Fixed'} links · ${n(Math.min(...k))} to ${n(Math.max(...k))}`,
    `Neighbour agreement ${n(m.local)}   ·   effective axes ${n(m.pr)}`);
}

function drawGlobe(w,h){
  const {angle:turn,lon,lat,east,north}=globe(v);
  const r=Math.min(h*.375,w*.25),cx=w*.30,cy=h*.48,R=Math.min(r*.65,w*.14),X=w*.795;
  const p=(a,b)=>[cx+r*cos(b)*cos(a),cy-r*cos(b)*sin(a)];
  glow(cx,cy,r*1.45,'#407e91',.36);
  circle(cx,cy,r,'#0b2537',true);
  for(let i=0;i<24;i++)line(cx,cy,...p(i*tau/24,0),'#25485d');
  for(let i=0;i<9;i++)circle(cx,cy,r*cos(i*Math.PI/18),i?'#325266':'#789ba4');
  const [x,y]=p(lon,lat);
  circle(cx,cy,r*cos(lat),lat<0?'#80694a':grid);
  path(t=>p(t*lon,lat),gold,2.4);
  const dx=-sin(lon)*east-cos(lon)*sin(lat)*north,dy=cos(lon)*east-sin(lon)*sin(lat)*north;
  arrow(...p(0,lat),cx+r*cos(lat),cy-r*.27,gold,2);
  arrow(x,y,x+dx*r*.36,y-dy*r*.36,ice,2.8);star(x,y,4,ice);
  dial(X,cy,R);line(X-R,cy,X+R,cy);line(X,cy-R,X,cy+R);
  text('N',X,cy-R-14,chalk,12);
  arrow(X,cy,X+R*.88,cy,gold,3);
  arrow(X,cy,X+R*.79*east,cy-R*.79*north,ice,3);
  star(X+R*.79*east,cy-R*.79*north,3,ice);
  text('From the north',cx,h*.93,lat<0?gold:chalk,12);
  text('Local compass',X,h*.93,ice,12);
  report(`Carried angle  ${angle(turn)}`,`${lat<0?'Far side · ':''}Travelled ${angle(lon)}   ·   visible turn ${angle(Math.atan2(north,east))}`);
}

function drawSpin(w,h){
  const {q,axes,a}=spin(v,reverse);
  const r=Math.min(h*.37,w*.246),x=w*.309,y=h*.48,X=w*.78,R=r*.55;
  const project=([i,j,k])=>[x+r*(.8*i-.6*j),y+r*(.36*i+.48*j-.8*k)];
  glow(x,y,1.42*r,'#245372',.52);circle(x,y,r,'#3d6175');
  for(let i=0;i<12;i++){
    const l=i*Math.PI/12;
    path(t=>project([cos(l)*cos(t*tau),sin(l)*cos(t*tau),sin(t*tau)]),'#254355');
  }
  for(let i=-6;i<=6;i++){
    const b=i*Math.PI/14;
    path(t=>project([cos(b)*cos(t*tau),cos(b)*sin(t*tau),sin(b)]),'#254355');
  }
  axes.forEach((u,i)=>{
    const col=[gold,ice,blue][i],from=project([+(i===0),+(i===1),+(i===2)]);
    ctx.setLineDash([2,6]);line(x,y,...from,col);ctx.setLineDash([]);
    const target=project(u);
    arrow(x,y,...target,col,3);star(...target,4,col);
    text('xyz'[i],...project(u.map(c=>1.14*c)),col,14);
  });
  dial(X,y,R);
  path(t=>[X+R*.85*cos(t*a),y-R*.85*sin(t*a)],'#a68755',2);
  hand(X,y,R*.85,a,gold);
  text('+1',X+R+11,y,chalk,12);text('−1',X-R-13,y,chalk,12);
  text('Rotating frame',x,h*.94,chalk,13);
  text('Half angle',X,h*.94,gold,13);
  report(reverse?'x, then z':'z, then x',`q = (${q.map(z=>n(z)).join(', ')})`);
}

function drawPair(w,h){
  const {a,b,k,zero}=model,{reading,turn,gap,energy}=comparison(model);
  const r=Math.min(h*.30,w*.126),y=h*.45,f=[w*.17,w*.5,w*.83],small=w<520;
  for(const [i,name] of ['Blue','Comparison','Gold'].entries()) {
    dial(f[i],y,r);
    text(name,f[i],y-r-27,i===0?ice:i===2?gold:chalk,small?12:15);
  }
  const [L,C,B]=f;
  line(L+r,y,C-r,y,ice,1.4);
  arrow(B-r,y,C+r,y,gold,1.6);
  for(const [x,a0] of [[L,0],[B,zero]]) line(x+r*.8*cos(a0),y-r*.8*sin(a0),x+r*1.1*cos(a0),y-r*1.1*sin(a0),chalk,4);
  hand(L,y,r*.73,a,ice);hand(B,y,r*.73,b,gold);
  const principal=Math.atan2(sin(gap),cos(gap));
  path(t=>[C+r*.54*cos(a+t*principal),y-r*.54*sin(a+t*principal)],'#e6f2fa88',2.5);
  hand(C,y,r*.82,a,ice);hand(C,y,r*.7,reading+turn,gold);
  for(const [i,s] of [angle(a),`Gap ${angle(principal)}`,angle(reading)].entries()) text(s,f[i],y+r+24,i===2?gold:ice,small?13:16);
  text(`Link in local coordinates  ${angle(turn)}`,C,h*.92,chalk,13);
  report(`Energy  ${n(energy,3)}`,`${adaptive?'Living':'Fixed'} strength  ${n(k,3)}   ·   agreement  ${n(cos(gap))}`);
}
const render={motion:drawSpring,geometry:drawGlobe,rotation:drawSpin,primitive:drawPair,order:drawRing}[kind];
function draw(){backdrop();render(view.w,view.h);}

let audio;
function stopTone() {
  if(!audio) return;
  const {osc,gain,ac}=audio;
  gain.gain.setTargetAtTime(0,ac.currentTime,.012);osc.stop(ac.currentTime+.08);
  audio=null;action.textContent='Hear the wave';
}
function tune(){
  if(!audio)return;
  const {osc,gain,ac}=audio;
  osc.frequency.setTargetAtTime(512/spring(v,0).period,ac.currentTime,.025);
  gain.gain.setTargetAtTime(.055*v[2]/25,ac.currentTime,.02);
}
function toggleTone() {
  if(audio){stopTone();return;}
  const ac=audioContext();
  if(!ac){action.textContent='Sound unavailable';return;}
  const osc=ac.createOscillator(),gain=ac.createGain();
  osc.type='sine';gain.gain.value=0;
  osc.connect(gain).connect(ac.destination);
  audio={osc,gain,ac};tune();osc.start();
  action.textContent='Mute';player.set(true);
}
function pause(){player.set(false);stopTone();}
load(0);
player=clock(canvas,view,play,advance,draw,kind==='motion'&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
play.addEventListener('click',()=>{
  if(!player.playing)stopTone();
  const j=kind==='geometry'?1:kind==='rotation'?0:-1;
  if(j>=0&&player.playing&&v[j]>=Number(inputs[j].max))v[j]=0;
});
inputs.forEach((el,i)=>el.addEventListener('input',()=>{
  v[i]=Number(el.value);
  if(kind==='motion')tune();
  else if(kind==='geometry'||kind==='rotation')pause();
  initialise();draw();
}));
compare?.addEventListener('click',()=>{adaptive=!adaptive;initialise();draw();});
action.addEventListener('click',()=>{
  if(kind==='motion') toggleTone();
  if(kind==='geometry'){pause();v[1]=360;controls();}
  if(kind==='rotation'){reverse=!reverse;action.textContent=reverse?'Apply z first':'Reverse the order';}
  if(kind==='order'){pause();model.phase[0]+=2.2;}
  if(kind==='primitive'){pause();v[0]=-v[1];initialise();}
  draw();
});
$('[data-step]').addEventListener('click',()=>{
  pause();
  const j=kind==='geometry'?1:kind==='rotation'?0:-1;
  if(j>=0&&v[j]>=Number(inputs[j].max))v[j]=0;
  advance(kind==='order'||kind==='primitive' ? .01 : .05);draw();
});
$('[data-reset]').addEventListener('click',()=>{pause();initialise();draw();});
window.addEventListener('physics:lesson',e=>{stopTone();load(e.detail.index);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTone();});
window.addEventListener('pagehide',stopTone);
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stopTone();}).observe(root);
