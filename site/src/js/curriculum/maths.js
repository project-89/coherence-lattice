import {turn,chance,climb,transfer} from './maths-model.js';

// A shared visual vocabulary for ten different experiments. Coordinates are
// converted into screen space only when drawn. The text reports the same values.
const figure=document.querySelector('[data-instrument]');
const svg=figure.querySelector('svg');
const inputs=[...figure.querySelectorAll('input')];
const mode=figure.dataset.instrument;
const reading=document.querySelector('#reading');
const gold='#ffcf81', blue='#62dcd8', ivory='#fff8e8', grey='#9fb5c9', grid='#33475b';
const {cos,sin,PI,hypot}=Math;
const fmt=(x,d=2)=>String(+x.toFixed(d)).replace('-','−');
const percent=p=>fmt(100*p,3)+'%';
const dot=([x,y],colour=gold,r=5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>`;
const text=(x,y,label,c=grey,anchor='middle')=>`<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}">${label}</text>`;
const path=(pairs,c=gold,width=2,dash=false)=>`<polyline points="${pairs.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${dash?'stroke-dasharray="5 6"':''}/>`;
const line=(a,b,...opts)=>path([a,b],...opts);
function arrow(start,end,c=gold,dash=false) {
  const dx=end[0]-start[0],dy=end[1]-start[1];
  const angle=Math.atan2(dy,dx)*180/PI;
  if(hypot(dx,dy)<10)return dot(end,c);
  return line(start,end,c,2.7,dash)+path([145,0,-145].map(a=>{
    const v=turn([a?11:0,0],a+angle);return [end[0]+v[0],end[1]+v[1]];
  }),c,3);
}
const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const frame=(x=300,y=150,s=1)=>(u,v)=>[x+s*u,y-s*v];
const ring=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${grid}" stroke-width="1.7"/>`;
function axes(at,w,h) {
  return line(at(-w,0),at(w,0),grey,1)+line(at(0,h),at(0,-h),grey,1);
}
const xy=(a,b)=>'('+fmt(a)+', '+fmt(b)+')';
let practice=1, goal=1;
const graphs={
  'number-line'(n,s){
    const pos=x=>[285+26*x,150], end=2+n*s;
    let g=line(pos(-9),pos(10),grey);
    for(let i=-9;i<=10;i++){
      const [x]=pos(i);
      g+=line([x,144],[x,161],i?grey:ivory,1.5);
      if(i%2===0)g+=text(x,191,fmt(i),i?grey:ivory);
    }
    g+=line([285,83],[285,213],ivory,1,true)+text(285,65,'home',ivory);
    for(let i=0;i<Math.abs(n);i++) {
      const from=pos(2+Math.sign(n)*i*s)[0], to=pos(2+Math.sign(n)*(i+1)*s)[0];
      g+=path(curve(30,t=>[from+(to-from)*t,150-24*sin(PI*t)]),gold,2);
    }
    g+=dot(pos(2),blue,8)+dot(pos(end))+text(300,251,'west     ←     metres     →     east');
    return [g,`Position ${fmt(end)} m  ·  Walked ${fmt(Math.abs(n*s))} m`];
  },
  functions(t,h){
    const p=(x,y)=>[58+x*96,253-y*8.6], f=x=>p(x,x*x);
    let g='';
    for(let i=0;i<=5;i++){
      g+=line(p(0,i*5),p(5,i*5),grid,1)+text(39,p(0,i*5)[1]+6,i*5);
      g+=line(p(i,0),p(i,25),grid,1)+text(p(i,0)[0],280,i);
    }
    const a=f(t),b=f(t+h);
    const tangent=x=>p(x,t*t+2*t*(x-t));
    g+=path(curve(120,r=>f(5*r)),ivory,2)+line(tangent(Math.max(0,t-1.6)),tangent(t+1.6),blue,3);
    g+=path([a,[b[0],a[1]],b],gold,1.4,true)+line(a,b,gold,3.6)+dot(a,blue)+dot(b);
    g+=text(83,29,'position (m)',grey,'start')+text(593,280,'s');
    return [g,`Average ${fmt(2*t+h)} m/s  ·  Instantaneous ${fmt(2*t)} m/s`];
  },
  vectors(x,y){
    const p=frame(300,148,24);
    let g='';
    for(let i=-5;i<=5;i++)g+=line(p(i,-5),p(i,5),grid,1)+line(p(-5,i),p(5,i),grid,1);
    g+=axes(p,6,5.6)+text(105,155,'west')+text(492,155,'east');
    g+=path([p(0,0),p(x,0),p(x,y)],blue,3,true)+arrow(p(0,0),p(x,y))+dot(p(0,0),ivory,4);
    return [g,`${xy(x,y)}  ·  Walk ${Math.abs(x)+Math.abs(y)}  ·  Fly ${fmt(hypot(x,y))} blocks`];
  },
  'unit-circle'(deg){
    const p=frame(126,146,92), [x,y]=turn([1,0],deg);
    const wave=u=>[260+307*u,146-92*sin(2*PI*u)];
    let g=ring(126,146,92)+axes(p,1.14,1.15);
    g+=line([260,146],[567,146],grey,1)+path(curve(180,wave),grid,2.4);
    g+=path(curve(180,t=>wave(t*deg/360)),blue,3)+line(p(x,y),wave(deg/360),gold,1.5,true);
    g+=path([p(0,0),p(x,0),p(x,y)],blue,3)+arrow(p(0,0),p(x,y))+dot(wave(deg/360));
    for(let i=0;i<=4;i++)g+=text(wave(i/4)[0],277,['0','π/2','π','3π/2','2π'][i]);
    return [g,`${fmt(deg*PI/180,3)} radians  ·  cos ${fmt(x,3)}  ·  sin ${fmt(y,3)}`];
  },
  'complex-numbers'(deg,scale){
    const p=frame(300,150,37), z=[2,1], [x,y]=turn(z,deg,scale);
    let g='';
    for(let i=-3;i<=3;i++)g+=line(p(-3.5,i),p(3.5,i),grid,1)+line(p(i,-3.5),p(i,3.5),grid,1);
    g+=axes(p,4.4,3.7)+text(295,18,'i',grey,'end')+text(477,156,'real',grey,'start');
    g+=path(curve(80,t=>p(...turn(z,t*deg))),ivory,1.5,true)+arrow(p(0,0),p(...z),blue)+arrow(p(0,0),p(x,y));
    g+=dot(p(x,y))+text(51,106,'input',blue,'start')+text(51,136,'2 + i',ivory,'start');
    return [g,`Product  ${fmt(x)} ${y<-.005?'−':'+'} ${fmt(Math.abs(y))}i  ·  Length ${fmt(hypot(x,y))}`];
  },
  phasors(gap,deg){
    const p=frame(300,151,119),a=turn([1,0],deg),b=turn([1,0],deg+gap);
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,r=hypot(x,y);
    let g=ring(300,151,119)+axes(p,1.2,1.18)+line(p(...a),p(...b),grey,1.2,true);
    g+=arrow(p(0,0),p(...a),blue)+arrow(p(0,0),p(...b))+line(p(0,0),p(x,y),ivory,2.4)+dot(p(x,y),ivory,6);
    g+=text(90,103,'mean',ivory)+text(90,134,fmt(r,3),ivory);
    return [g,`Mean ${xy(x,y)}  ·  ${r<1e-8?'No mean direction':'Length '+fmt(r,3)}`];
  },
  matrices(s,h){
    const p=frame(300,150,46), m=(x,y)=>p(x+s*y,h*y);
    let g='';
    for(let i=-2;i<=2;i++)g+=line(p(-2,i),p(2,i),grid,1)+line(p(i,-2),p(i,2),grid,1);
    for(let i=-2;i<=2;i++)g+=line(m(-2,i),m(2,i),blue,1.2)+line(m(i,-2),m(i,2),blue,1.2);
    g+=`<polygon fill="${gold}" fill-opacity=".32" points="${[m(0,0),m(1,0),m(1,1),m(0,1)].map(p=>p.join(',')).join(' ')}"/>`;
    g+=arrow(p(0,0),m(1,0),ivory)+arrow(p(0,0),m(0,1))+dot(m(1,1));
    return [g,`North becomes ${xy(s,h)}  ·  Signed area ${fmt(h)}`];
  },
  chance(n,batches){
    const {p,any,distribution}=chance(n,batches);
    let g='';
    distribution.forEach((v,i)=>{
      const x=26+i*50,h=v*810,c=i>=n?gold:blue;
      g+=`<rect x="${x}" y="${248-h}" width="42" height="${h}" rx="1" fill="${c}" />`;
      g+=text(x+21,277,i,c);
    });
    g+=text(30,28,'hits in ten guesses',grey,'start');
    return [g,`One batch ${percent(p)}  ·  Any of ${batches}  ${percent(any)}`];
  },
  gradients(rate,steps){
    const moves=climb(rate,steps);
    // Keep the plot fixed for comparisons until a step crosses its edge.
    const limit=Math.max(2.25,...moves.map(([x])=>Math.abs(x)*1.08));
    const p=([x,y])=>[300+259*x/limit,40+(4-y)*210/(limit**2)];
    let g=path(curve(128,t=>{const x=(2*t-1)*limit;return p([x,4-x*x]);}),ivory,2);
    g+=line([300,42],[300,255],grid,1,true)+text(300,26,'peak');
    g+=path(moves.map(p),gold,1.8,true);
    moves.forEach((point,i)=>{
      const opacity=i===0 ? 1 : .35+.65*i/steps;
      g+=`<g opacity="${opacity}">${dot(p(point),i===0?blue:gold,4+2*i/5)}</g>`;
    });
    g+=text(300,284,`x from −${fmt(limit)} to ${fmt(limit)}`);
    const [x,y]=moves.at(-1);
    return [g,`Step ${steps}  ·  x = ${fmt(x,4)}  ·  Score ${fmt(y,4)}`];
  },
  transfer(count,deg){
    const data=transfer(count,deg,practice,goal);
    let g=text(174,35,'bond')+text(273,35,'new gap')+text(448,35,'score');
    data.forEach(({bond,next,score},i)=>{
      const y=90+i*72;
      g+=text(20,y+6,['Practice','Fixed +','Fixed −'][i],i?ivory:gold,'start')+text(174,y+6,fmt(bond))+text(273,y+6,fmt(next*180/PI,1)+'°');
      g+=line([345,y],[505,y],grid,8)+line([425,y-14],[425,y+14],ivory,1);
      g+=line([425,y],[425+80*score,y],i?blue:gold,7)+text(558,y+6,fmt(score),ivory);
    });
    return [g,`Practice ${practice>0?'together':'opposite'}  ·  Test ${goal>0?'together':'opposite'}`];
  }
};
function draw(){
  const values=inputs.map(input=>+input.value);
  inputs.forEach((input,i)=>input.parentElement.querySelector('output').value=fmt(values[i]));
  const [markup,description]=graphs[mode](...values);
  svg.innerHTML=markup;
  reading.value=description;
  if(mode==='transfer') for(const b of figure.querySelectorAll('[data-example]')){
    b.setAttribute('aria-pressed',String(b.dataset.example===[practice,goal].join(',')));
  }
}
const play=figure.querySelector('#play-scene');
let animation=0;
function stop(){
  cancelAnimationFrame(animation);
  animation=0;
  if(play) play.textContent=play.dataset.label;
}
if(play){
  const control=inputs[Number(play.dataset.index)];
  play.dataset.label=play.textContent;
  play.addEventListener('click',()=>{
    if(animation) { stop(); return; }
    const start=performance.now(), end=+control.max;
    if(+control.value>=end)control.value=control.min;
    const from=+control.value;
    const duration=6000*(end-from)/(end-control.min);
    play.textContent='Pause';
    function frame(now){
      const t=Math.max(0,Math.min((now-start)/duration,1));
      control.value=from+t*(end-from);
      draw();
      if(t<1) animation=requestAnimationFrame(frame);
      else stop();
    }
    animation=requestAnimationFrame(frame);
  });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); });
  window.addEventListener('pagehide',stop);
}
for(const input of inputs) input.addEventListener('input',()=>{stop();draw();});
for(const btn of figure.querySelectorAll('[data-example]')){
  btn.addEventListener('click',()=>{
    stop();
    const values=btn.dataset.example.split(',').map(Number);
    if (mode==='transfer') [practice,goal]=values;
    else inputs.forEach((input,i)=>{input.value=values[i];});
    draw();
  });
}
figure.querySelector('#reset-scene').addEventListener('click',()=>{
  stop();
  inputs.forEach(e=>e.value=e.defaultValue);
  practice=goal=1;
  draw();
});
draw();
