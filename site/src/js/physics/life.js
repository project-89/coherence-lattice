import {DT, RELEASE, LAST_TICK, SHOCK_TICK, sites, edges, sizes, history} from './life-model.js';

const $ = name=>document.getElementById('life-'+name);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tau=2*Math.PI;
const tickOff=Math.round(RELEASE/DT);
const plates=['moving','fixed'].map((name,i)=>({
  canvas:$(name),stats:$(name+'-stats').querySelectorAll('dd'),adaptive:i===0
}));
let tick=reduced.matches ? SHOCK_TICK-1 : 78, playing=!reduced.matches, stopAt=SHOCK_TICK-1;
let visible=false, raf=0, previous=0, fraction=0;
let radius, angle, feedback;

const hex=new Path2D();
for(let i=0;i<6;i++) hex.lineTo(0.531*Math.cos(i*tau/6+tau/12),0.531*Math.sin(i*tau/6+tau/12));
hex.closePath();

function circle(c,x,y,r){
  c.beginPath(); c.arc(x,y,r,0,tau);
}
function paint({canvas,data},frame) {
  const c=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height;
  const unit=h/23.8;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,w,h);
  c.setTransform(unit,0,0,unit,w/2,h/2);
  const bg=c.createRadialGradient(0,0,0,0,0,11.75);
  bg.addColorStop(0,'#14304a'); bg.addColorStop(.78,'#132e41'); bg.addColorStop(1,'#07152300');
  c.fillStyle=bg; circle(c,0,0,11.85); c.fill();
  c.lineWidth=.035;
  c.strokeStyle='#85ceea40'; circle(c,0,0,10.7); c.stroke();
  c.setLineDash([.04,.28]); circle(c,0,0,10.95); c.stroke(); c.setLineDash([]);
  c.save(); c.rotate(angle*Math.PI/180);
  c.lineWidth=Math.max(.09,2/unit); c.lineCap='round';
  for(const [side,colour] of [[0,'#ffdb9f'],[Math.PI,'#91e9ec']]){
    c.globalAlpha=tick<tickOff?1:.25;
    if(tick>=tickOff)c.setLineDash([.15,.26]);
    c.beginPath(); c.arc(0,0,11.22,side-.61,side+.61);
    c.strokeStyle=colour; c.stroke();
    if(tick<tickOff) {
      for(let i=-2;i<=2;i++){
        const a=side+.237*i;
        circle(c,11.22*Math.cos(a),11.22*Math.sin(a),i===0?.18:.108);
        c.fillStyle=colour; c.fill();
      }
    }
  }
  c.restore();
  const {z,k}=frame;
  c.lineCap='round';
  for(let e=0;e<edges.length;e++){
    const [i,j]=edges[e], a=sites[i], b=sites[j];
    c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y);
    c.strokeStyle='rgba(125,199,218,'+(.45*k[e])+')';
    c.lineWidth=.045+.058*k[e]; c.stroke();
  }
  const gel=c.createRadialGradient(-.13,-.17,0,-.08,-.05,.63);
  gel.addColorStop(0,'#e4faff41'); gel.addColorStop(.45,'#deeff706'); gel.addColorStop(.90,'#04102445');
  gel.addColorStop(1,'#c3f6ff18');
  for(let i=0;i<sites.length;i++){
    const {x,y}=sites[i],a=z[i],b=Math.cos(a),d=Math.sin(a),s=Math.abs(b);
    const rgb=b<0?'255,196,109':'99,228,236';
    c.save(); c.translate(x,y);
    c.fillStyle='rgba('+rgb+','+(.038+.47*s)+')'; c.fill(hex);
    c.fillStyle=gel; c.fill(hex);
    c.strokeStyle='rgba('+rgb+','+(.18+.42*s)+')';
    c.lineWidth=.027; c.stroke(hex);
    if(tick<tickOff && data.cue[i]){
      c.strokeStyle=b<0?'#ffd895':'#91e9ec'; c.lineWidth=.06; c.stroke(hex);
    }
    c.beginPath(); c.moveTo(-.21*b,.21*d); c.lineTo(.25*b,-.25*d);
    c.strokeStyle='#e5fcffcf'; c.lineWidth=.047; c.stroke();
    c.fillStyle=s<.1?'#c6dbec':b<0?'#ffebc6':'#d7ffff';
    circle(c,.25*b,-.25*d,.111); c.fill();
    c.restore();
  }
  if(radius>0){
    const pen=Math.max(.08,1.35/unit);
    circle(c,-4,0,radius); c.lineWidth=pen*2.3; c.strokeStyle='#071523bd'; c.stroke();
    c.lineWidth=pen; c.setLineDash([pen*3,pen*2]); c.strokeStyle='#fff7e9'; c.stroke(); c.setLineDash([]);
  }
}

function draw(){
  const message = tick<tickOff?'Two poles send a signal':tick<SHOCK_TICK?
    'Signals off · the clocks continue':!radius?'No patch turned':tick===SHOCK_TICK?
    'The patch turns':'After the turn';
  $('status').textContent=message;
  $('now').textContent='t = '+(tick*DT).toFixed(1);
  $('time').value=tick;
  $('time').setAttribute('aria-valuetext',(tick*DT).toFixed(1)+' model units. '+message);
  let spoken=message+'. ';
  for(const plate of plates){
    const f=plate.data.frames[tick];
    paint(plate,f);
    const values=[Math.round(f.contrast*100)+'%',f.seam.toFixed(2),f.changed?f.restored+' / '+f.changed:'—'];
    plate.stats.forEach((v,i)=>v.textContent=values[i]);
    spoken+=(plate.adaptive?'Adaptive':'Fixed')+' contrast '+values[0]+', seam '+values[1]+', restored '+values[2]+'. ';
  }
  $('play').textContent=playing?'Pause':tick===LAST_TICK?'Replay':'Play';
  if(!playing) $('live').textContent=spoken;
}

function reset(){
  radius=sizes[Number($('size').value)]; angle=Number($('angle').value); feedback=$('feedback').checked;
  $('zone').hidden=!radius;
  $('sheet').querySelector('[data-life-tick="349"]').textContent=radius?'Before turn':'Midpoint';
  for(const p of plates) p.data=history({radius,angle,feedback,adaptive:p.adaptive});
  draw(); schedule();
}
function schedule(){
  if(!visible || document.hidden || !playing) {
    if(raf) cancelAnimationFrame(raf);
    raf=previous=0;
  } else if (!raf) raf=requestAnimationFrame(frame);
}
function frame(now){
  raf=0;
  fraction+=previous?Math.min(120,now-previous)*.055:0;
  previous=now;
  if(fraction>=1){
    tick=Math.min(stopAt,tick+Math.floor(fraction));
    fraction%=1;
    if(tick>=stopAt) playing=false;
    draw();
  }
  schedule();
}
function seek(n){
  playing=false; tick=n; draw(); schedule();
}
$('play').addEventListener('click',()=>{
  if(tick===LAST_TICK) tick=0;
  playing=!playing;
  stopAt=radius && tick<SHOCK_TICK-1?SHOCK_TICK-1:LAST_TICK;
  draw(); schedule();
});
$('time').addEventListener('input',e=>seek(Number(e.target.value)));
for(const b of $('sheet').querySelectorAll('[data-life-tick]')) b.addEventListener('click',()=>seek(Number(b.dataset.lifeTick)));
for(const id of ['angle','size','feedback']) $(id).addEventListener('change',()=>{playing=false;reset();});
window.addEventListener('physics:lesson',e=>{
  const i=e.detail.index;
  tick=[0,180,349,349,349,740][i];
  playing=false;
  $('feedback').checked=i!==2;
  $('angle').value=i===5?'90':'0';
  $('size').value=i===5?'1':'2';
  reset();
});
new ResizeObserver(()=>{
  for(const p of plates) {
    const width=Math.round(Math.min(2.5,window.devicePixelRatio||1)*p.canvas.getBoundingClientRect().width);
    if(width>0){ p.canvas.width=width; p.canvas.height=Math.round(width*492/560); }
  }
  draw();
}).observe($('sheet'));
new IntersectionObserver(([e])=>{visible=e.isIntersecting; schedule();}).observe($('sheet'));
document.addEventListener('visibilitychange',schedule);
reduced.addEventListener('change',()=>{ if(reduced.matches) seek(tick); });
reset();
