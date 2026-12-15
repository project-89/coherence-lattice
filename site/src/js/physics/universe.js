import {field,integrate,bond,pulse,winding,stepSize,sibling,deviation} from './universe-model.js';
import {surface,clock,gold,ice,grid,chalk} from './observatory.js';

const root=document.querySelector('.pj-cosmos');
const $=s=>root.querySelector(s),canvas=$('canvas'),v=surface(canvas);
const {ctx,circle,glow,star,hand,dial,text,line}=v;
const {cos,sin,PI}=Math;
const cues=['A single clock keeps its own time.','They cross, then drift apart.','Each hand now pulls the other.',
  'Give one clock a push. Watch its neighbours.','Look for the places where a wave curls back on itself.','Zoom in to watch one small neighbourhood.'];
const scales=[...root.querySelectorAll('[data-scale]')];
const play=$('[data-play]'),begin=$('[data-begin]'),inspect=$('[data-inspector]');
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)').matches;
let f,scale,selected,zoom=false,defects=false,adaptive=true,player,story=false,curtain=0,focus,acc=0;
let geometry,unperturbed;
const sky=document.createElement('canvas');
const skyCtx=sky.getContext('2d');
const tau=2*PI;
function background(w,h){
  if(sky.width!==canvas.width||sky.height!==canvas.height){
    sky.width=canvas.width;sky.height=canvas.height;
    const g=skyCtx;
    g.scale(sky.width/w,sky.height/h);
    g.fillStyle='#040d1a';g.fillRect(0,0,w,h);
    for(const [x,y,r,color] of [[.26,.45,.61,'#133854'],[.78,.60,.46,'#0b3745'],[.57,.55,.42,'#302437']]){
      const grad=g.createRadialGradient(x*w,y*h,1,x*w,y*h,r*w);
      grad.addColorStop(0,color);grad.addColorStop(1,color+'00');
      g.fillStyle=grad;g.fillRect(0,0,w,h);
    }
    let seed=1234;
    const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    for(let i=0;i<w*h/360;i++){
      const x=next()*w,y=next()*h,r=.25+next()**6*1.4;
      g.fillStyle=i%3?'#c0f7ff':'#ffe1b0';g.globalAlpha=.05+.52*next()**2;
      g.beginPath();g.arc(x,y,r,0,tau);g.fill();
    }
    g.globalAlpha=1;
  }
  ctx.drawImage(sky,0,0,w,h);
}
function clocks(w,h) {
  const r=Math.min(h*.263,w*(scale ? .158 : .245)),y=h*.49;
  const x0=f.count>1?w*.258:w/2;
  if(scale===2) {
    const k=f.east[0],pull=k*sin(f.phase[1]-f.phase[0]);
    line(x0,y,w-x0,y,'#25485d',7);
    line(x0,y,w-x0,y,gold,Math.max(.5,2*k));
    const dot=Math.max(0,Math.min(w*.5-x0-r-3,Math.abs(pull)*13));
    star(w/2+dot*Math.sign(pull),y,3,gold);
  }
  for(let i=0;i<f.count;i++){
    const x=i?w-x0:x0,a=f.phase[i],col=i?gold:ice;
    glow(x,y,2*r,col,.14+.12*cos(a));circle(x,y,r,'#0c1c2e',true);
    dial(x,y,r);circle(x,y,r*.66,'#315267');
    const brightness=(1+cos(a))*.5;
    for(let m=0;m<40;m++){
      ctx.globalAlpha=(1-m/40)**2;
      circle(x+.8*r*cos(a-m*.035),y-.8*r*sin(a-m*.035),.048*r,col,true);
    }
    ctx.globalAlpha=1;hand(x,y,r*.8,a,col);
    glow(x+.8*r*cos(a),y-.8*r*sin(a),r*(.08+brightness*.5),col,.78);
    if(f.count>1)text(i?'Slower':'Faster',x,y+r+24,col,13);
    if(selected===i)circle(x,y,r+6,col+'55');
  }
}

// Depth and colour are functions of phase. This camera is an illustration,
// never an extra spatial degree of freedom in the solver. At the largest
// scale one visible sample spans several sites until the viewer zooms in.
function gridPicture(w,h) {
  const N=f.w,side=zoom?Math.min(10,N):N;
  const stride=zoom?1:Math.max(1,Math.ceil(N/(w>620?86:64)));
  const {xs,ys,light}=geometry;
  const offset=(q)=>Math.max(0,Math.min(N-side,q-Math.floor(side/2)));
  const x0=zoom?offset(focus%N):0,y0=zoom?offset(Math.floor(focus/N)):0;
  const samples=[];
  for(let i=0;i<side-1;i+=stride)samples.push(i);
  samples.push(side-1);
  const count=samples.length;
  const dense=count>26;
  const step=Math.min(w,h*1.65)/(count-1);
  const project=q=>{
    const s=(q%N-x0)/(side-1),t=(Math.floor(q/N)-y0)/(side-1);
    const c=cos(f.phase[q]),d=sin(f.phase[q]);
    xs[q]=w*(.50+(s-.5)*(.74+.24*t)+.068*(t-.5));
    ys[q]=h*(.233+.571*t-(dense ? .095 : .062)*c+.036*d+.065*(s-.5));
    light[q]=.5+.5*c;
  };
  const at=(i,j)=>x0+samples[i]+N*(y0+samples[j]);
  const palette=Array.from({length:32},(_,k)=>{
    const a=k/31;
    return `rgb(${Math.round(65+178*a)},${Math.round(179+63*a)},${Math.round(215-55*a)})`;
  });
  // Two families of filaments make local phase coherence visible.
  ctx.globalCompositeOperation='lighter';
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    const q=at(i,j);project(q);
    const l=light[q],x=xs[q],y=ys[q];
    const hue=palette[Math.round(l*31)];

    const wire=(p,K)=>{
      ctx.globalAlpha=(dense ? .10 : .22)*(.47+l)*Math.min(1.3,K);
      line(x,y,xs[p],ys[p],hue,dense ? .76 : 1.3);
    };
    if(i>0){const p=at(i-1,j);wire(p,stride===1?f.east[p]:1);}
    if(j>0){const p=at(i,j-1);wire(p,stride===1?f.south[p]:1);}
    ctx.globalAlpha=.44+.54*l;
    const r=dense ? (w<610 ? .44+.89*l*l : .54+1.43*l*l) : 1.15+1.72*l;
    if(!dense||l>.865 && (i+j)%2===0)glow(x,y,r*5.8,hue,.26);
    circle(x,y,r,hue,true);
    if(!dense) {
      const a=f.phase[q],len=.31*step;
      line(x,y,x+len*cos(a),y-len*sin(a),hue,1.5);
      circle(x+len*cos(a),y-len*sin(a),2,hue,true);
    }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  // All charges are calculated on elementary squares, even in overview.
  if(defects) for(let j=y0;j<y0+side-1;j++)for(let i=x0;i<x0+side-1;i++){
    const q=i+N*j,m=winding(f,q);
    if(!m)continue;
    let a=0,b=0;
    for(const p of [q,q+1,q+N,q+N+1]){project(p);a+=xs[p]/4;b+=ys[p]/4;}
    const col=m>0?gold:ice;
    circle(a,b,10,'#02101c',true);circle(a,b,10,col,false,1.7);text(m>0?'+':'−',a,b,col,14);
  }
  if(unperturbed){
    // The overview decimates the mesh, but the causal overlay visits every
    // site so a disturbance at an unsampled site remains visible.
    for(let j=y0;j<y0+side;j++)for(let i=x0;i<x0+side;i++){
      const q=j*N+i,delta=deviation(f,unperturbed,q);
      if(delta<.002)continue;
      project(q);
      const radius=3+Math.min(12,12*Math.sqrt(delta));
      circle(xs[q],ys[q],radius,'#ff8499',false,1.7);
    }
  }
  const edge=bond(f,selected);
  project(edge.start);project(edge.end);
  line(xs[edge.start],ys[edge.start],xs[edge.end],ys[edge.end],chalk,2.2);
  star(xs[selected],ys[selected],3.5);
  circle(xs[selected],ys[selected],11,'#ffffffb5');
  const cx=xs[selected],cy=ys[selected];
  line(cx-15,cy,cx-22,cy,chalk);line(cx+15,cy,cx+22,cy,chalk);
  geometry.samples=samples;geometry.at=at;
  const label=zoom?`${side} × ${side} window`:`${N} × ${N} clocks`;
  text(label,18,23,'#c9e6eb',12,'left');
  text(defects?'Winding   +  /  −':adaptive?'Living links':'Fixed control',w-18,23,adaptive?ice:gold,12,'right');
  if(stride>1) text(`Display stride · ${stride} sites`,w/2,h-17,chalk,12);
}
function draw(){
  const {w,h}=v;
  if(!w||!h)return;
  background(w,h);
  if(scale<3)clocks(w,h);else gridPicture(w,h);
  if(curtain>0){
    ctx.fillStyle=`rgba(1,5,11,${Math.min(1,curtain)})`;ctx.fillRect(0,0,w,h);
  }
  const edge=bond(f,selected);
  const theta=((f.phase[selected]/tau%1+1)%1)*360;
  const coordinate=f.h>1?`(${selected%f.w+1}, ${Math.floor(selected/f.w)+1})   `:'';
  const difference=unperturbed?'   ·   Δ '+(deviation(f,unperturbed,selected)*360/tau).toFixed(2)+'°':'';
  inspect.textContent=`${coordinate}${Math.round(theta)%360}°${edge?'   ·   K '+edge.k.toFixed(3):''}   ·   t ${(f.ticks*stepSize).toFixed(2)}`+difference;
}
function refresh(){
  scales.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===scale)));
  $('[data-cue]').textContent=unperturbed?'Rose rings show the effect of the last pulse above 0.002 radians. Δ compares the selected clock with an untouched copy.':cues[scale];
  $('[data-zoom]').textContent=zoom?'Zoom out':'Zoom in';
  $('[data-wind]').textContent=defects?'Hide winding':'Show winding';
  $('[data-compare]').textContent=adaptive?'Freeze links':'Use living links';
  $('[data-wind]').hidden=$('[data-zoom]').hidden=scale<3;
  $('[data-compare]').hidden=scale<2;
  begin.textContent=story?'Explore here':'Begin the story';
}
function reset(k){
  scale=k;f=field(k);unperturbed=null;
  zoom=defects=false;
  geometry={xs:new Float32Array(f.count),ys:new Float32Array(f.count),light:new Float32Array(f.count)};
  selected=f.h===1?0:Math.floor(f.w*.5)*(f.w+1);
  focus=selected;acc=0;
  refresh();
}
function leaveStory(){story=false;curtain=0;refresh();}
function startStory() {
  if(story){leaveStory();draw();return;}
  root.scrollIntoView({block:'nearest',behavior:'instant'});
  story=true;adaptive=true;reset(0);curtain=1.12;draw();player.set(true);
}
function step(){
  integrate(f,adaptive);
  if(unperturbed)integrate(unperturbed,adaptive);
}
function advance(dt){
  if(curtain>0)curtain=Math.max(0,curtain-dt*.75);
  acc+=dt*(scale<3?1:1.5);
  while(acc>=stepSize) {step();acc-=stepSize;}
  if(story && f.ticks>=[95,158,150,200,245][scale]){
    reset(scale+1);
    if(scale===5)leaveStory();
  }
}
function select(q) {
  if(q<0||q>=f.count)return;
  selected=q;
  if(zoom&&Math.max(Math.abs(q%f.w-focus%f.w),Math.abs(Math.floor(q/f.w)-Math.floor(focus/f.w)))>=4)focus=q;
  draw();
}
function kick(){
  if(scale>=3)unperturbed=sibling(f);
  leaveStory();pulse(f,selected);draw();
}
reset(root.dataset.start==='field'?0:4);
player=clock(canvas,v,play,advance,draw,!prefersStill,1000/30);
begin.addEventListener('click',startStory);
scales.forEach((b,k)=>b.addEventListener('click',()=>{leaveStory();reset(k);draw();}));
play.addEventListener('click',()=>{if(!player.playing){curtain=0;draw();}});
$('[data-step]').addEventListener('click',()=>{player.set(false);leaveStory();step();draw();});
$('[data-reset]').addEventListener('click',()=>{leaveStory();reset(scale);draw();});
$('[data-pulse]').addEventListener('click',kick);
$('[data-compare]').addEventListener('click',()=>{leaveStory();adaptive=!adaptive;reset(scale);draw();});
$('[data-zoom]').addEventListener('click',()=>{leaveStory();focus=selected;zoom=!zoom;refresh();draw();});
$('[data-wind]').addEventListener('click',()=>{leaveStory();defects=!defects;refresh();draw();});
canvas.addEventListener('click',e=>{
  leaveStory();
  if(scale<3){select(scale&&e.offsetX>v.w/2?1:0);return;}
  const {xs,ys,at,samples}=geometry;
  let best=Infinity,q=selected;
  for(let j=0;j<samples.length;j++)for(let i=0;i<samples.length;i++){
    const p=at(i,j),d=(xs[p]-e.offsetX)**2+(ys[p]-e.offsetY)**2;
    if(d<best){best=d;q=p;}
  }
  select(q);
});
canvas.addEventListener('keydown',e=>{
  if(e.code==='Space'){e.preventDefault();kick();return;}
  const by={ArrowLeft:-1,ArrowRight:1,ArrowUp:-f.w,ArrowDown:f.w}[e.key];
  if(!by)return;
  e.preventDefault();leaveStory();
  if(Math.abs(by)===1&&Math.floor(selected/f.w)!==Math.floor((selected+by)/f.w))return;
  select(selected+by);
});
window.addEventListener('physics:lesson',e=>{
  leaveStory();player.set(false);adaptive=true;reset(e.detail.index);draw();
});
