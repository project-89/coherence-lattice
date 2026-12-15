import {setupHiDPICanvas} from '../common.js';
import {ringState, advanceRing, motion} from './clock-model.js';

function reveal(){
  const section=document.getElementById(location.hash.slice(1));
  if(section?.matches('details')){
    section.open=true;
    section.scrollIntoView({block:'start',behavior:'instant'});
  }
}
window.addEventListener('hashchange',reveal);
document.querySelector('.future').addEventListener('click',e=>{
  const href=e.target.closest('a')?.getAttribute('href');
  if(href===location.hash) reveal();
});
reveal();

const $=id=>document.getElementById(id);
const area=$('ring'), ctx=setupHiDPICanvas(area,600,436);
const {sin,cos,PI}=Math, tau=2*PI;
const gold='#ffdb9f', ice='#91e9ec';
const dot=(x,y,r,c)=>{
  ctx.fillStyle=c;
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
};
function circle(x,y,r,c,w=1){
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
}
function line(x,y,u,v,c,w){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
}
const notes={
  hand:'The centre enlarges the hand at the top. Give it a nudge. Which neighbours respond first?',
  bonds:'Thicker links have a stronger pull for the same gap. Nudge the top hand and watch the links on either side.',
  mean:'The gold arrow averages the twelve hands. It grows longer as they line up. What makes it shrink?'
};
let state=ringState(), view='hand';
function draw(){
  const {phase,k}=state, n=phase.length;
  ctx.clearRect(0,0,600,436);
  ctx.save();ctx.translate(300,218);ctx.lineCap='round';
  const point=(i,r=166)=>[r*sin(tau*i/n),-r*cos(tau*i/n)];
  for(let j=0;j<120;j++) {
    const a=tau*j/120;
    const len=j%10?3:10;
    line(207*sin(a),-207*cos(a),(207-len)*sin(a),-(207-len)*cos(a),'#9edbe57d',1);
  }
  circle(0,0,212,'#96dfe247');
  circle(0,0,101,'#96dfe238');
  circle(0,0,96,'#96dfe22e');
  let sx=0,sy=0;
  for(let i=0;i<n;i++){
    const [x,y]=point(i), [u,v]=point(i+1);
    const thick=Math.min(13,1+5.2*k[i]);
    line(x,y,u,v,view==='bonds'?gold:'#76c3cc82',thick);
    const dx=cos(phase[i]),dy=-sin(phase[i]);
    sx+=dx/n;sy+=dy/n;
    // Radial spokes connect copies of a hand with identical directions.
    if(view==='mean'||(view==='hand'&&!i)) {
      line(x,y,86*dx,86*dy,view==='hand'?'#ffdb9f5e':'#9aeafa29',1.1);
      line(0,0,86*dx,86*dy,'#a6eef969',1.6);
      dot(86*dx,86*dy,3,ice);
    }
  }
  for(let i=0;i<n;i++){
    const [x,y]=point(i);
    const dx=cos(phase[i]),dy=-sin(phase[i]), colour=i===0?gold:ice;
    dot(x,y,29,'#0b2134');circle(x,y,29,colour,1.3);
    for(let j=0;j<12;j++)dot(x+24*cos(tau*j/12),y+24*sin(tau*j/12),1,'#b3d2e380');
    line(x,y,x+20*dx,y+20*dy,colour,2.7);
    dot(x+20*dx,y+20*dy,3.7,colour);dot(x,y,2.5,colour);
  }
  if(view==='bonds'){
    ctx.textAlign='center';ctx.fillStyle=gold;ctx.font='500 32px sans-serif';
    ctx.fillText(k[0].toFixed(2),0,2);
    ctx.font='16px sans-serif';ctx.fillStyle='#d5e5ed';ctx.fillText('top right bond',0,28);
  }else{
    const [x,y]=view==='hand'?[cos(phase[0]),-sin(phase[0])]:[sx,sy];
    for(let i=0;i<60;i++){
      line(...point(i/5,93),...point(i/5,i%5?90:86),'#e0fafa8c',1.2);
    }
    ctx.shadowColor=gold;ctx.shadowBlur=9;
    line(0,0,x*86,y*86,gold,4.3);dot(86*x,86*y,6,gold);
    ctx.shadowBlur=0;dot(0,0,5,'#0b2134');circle(0,0,5,gold,2);
  }
  ctx.restore();
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const player=motion(area,$('ring-play'),()=>advanceRing(state),draw,!reduced.matches);
reduced.addEventListener('change',()=>player.set(!reduced.matches));
$('ring-nudge').onclick=()=>{state.phase[0]+=PI/2;draw();};
$('ring-reset').onclick=()=>{state=ringState();player.set(false);draw();};
const tabs=document.querySelectorAll('[data-view]');
for(const tab of tabs)tab.onclick=()=>{
  view=tab.dataset.view;
  for(const t of tabs)t.setAttribute('aria-pressed',String(t===tab));
  $('ring-note').textContent=notes[view];
  draw();
};
$('ring-note').textContent=notes.hand;
draw();
