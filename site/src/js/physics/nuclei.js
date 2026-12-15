import {shell,binding} from './nuclei-model.js';
const $=id=>document.getElementById('nu-'+id);
const canvas=$('shell'), context=canvas.getContext('2d');
const buttons=document.querySelectorAll('[data-wraps]');
const shapes={
  2:['A belt of light','Two dark poles face one another across a bright equator. Try looking straight down the axis.'],
  3:['A tetrahedron','Look for four bright regions. Three can form a triangle with the fourth lifted above it.'],
  4:['A cube','Look for eight bright corners and six darker faces. Can you turn a square face towards you?']
};
let b=2, points, cells, yaw=28, tilt=32, drag, animation, time;
const rad=Math.PI/180;
function draw() {
  const w=canvas.width, h=canvas.height, r=Math.min(w,h)*.438;
  if (!points || r===0) return;
  const cy=Math.cos(yaw*rad),sy=Math.sin(yaw*rad),ct=Math.cos(tilt*rad),st=Math.sin(tilt*rad);
  const c=context;
  c.setTransform(1,0,0,1,w/2,h/2); c.clearRect(-w/2,-h/2,w,h);
  const aura=c.createRadialGradient(0,0,0,0,0,r*1.25);
  aura.addColorStop(0,'#155266'); aura.addColorStop(.72,'#0d3045'); aura.addColorStop(1,'#071523');
  c.fillStyle=aura;c.fillRect(-w/2,-h/2,w,h);
  c.beginPath(); c.arc(0,0,r*1.035,0,Math.PI*2);
  c.lineWidth=.65; c.strokeStyle='#41657a'; c.stroke();
  const raised=$('raise').checked;
  for (const p of points) {
    const k=r*(raised ? .45+.55*Math.sqrt(p.light) : 1);
    const u=p.x*cy-p.z*sy, v=p.z*cy+p.x*sy;
    const depth=v*ct-p.y*st;
    if (depth < -.16) continue;
    const x=k*u, y=k*(p.y*ct+v*st);
    c.globalAlpha=Math.max(.04,.32+.68*depth)*(.14+.86*p.light);
    c.fillStyle=p.colour;
    const size=r*(.004+.009*p.light);
    c.beginPath(); c.arc(x,y,size,0,2*Math.PI); c.fill();
  }
  c.globalAlpha=1;
}
function changeAngle(angle) {
  yaw=(angle%360+360)%360;
  $('view').value=Math.round(yaw);
  draw();
}
function stop() {
  if (animation) cancelAnimationFrame(animation);
  animation=null; $('spin').textContent='Turn';
}
function spin(now) {
  changeAngle(yaw+Math.min(60,now-time)*.025); time=now;
  animation=requestAnimationFrame(spin);
}
$('spin').onclick=()=>{
  if (animation) return stop();
  time=performance.now();
  $('spin').textContent='Pause'; animation=requestAnimationFrame(spin);
};
$('view').oninput=e=>{stop(); yaw=Number(e.target.value); draw();};
$('raise').onchange=draw;
canvas.onpointerdown=e=>{
  stop(); drag=[e.clientX,e.clientY,yaw,tilt]; canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if (!drag||!canvas.hasPointerCapture(e.pointerId)) return;
  tilt=drag[3]+(e.clientY-drag[1])*.55;
  changeAngle(drag[2]+(e.clientX-drag[0])*.55);
};
canvas.onlostpointercapture=()=>{drag=null;};
document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
new ResizeObserver(()=>{
  const {width,height}=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);
  draw();
}).observe(canvas);

function audit() {
  if (!cells) return;
  const {shape,shapeGrid,energies}=cells.find(c=>c.b===b);
  $('success').textContent='Separate lattice test · '+shapeGrid+' sites per edge. Adaptive '+shape.living.join('/')+' and frozen '+shape.frozen.join('/')+' starts passed the shape test.';
  $('size').disabled=b!==4;
  $('size-note').hidden=b===4;
  if (b!==4) $('size').value='32';
  const row=energies.find(e=>e.wall===$('wall').value && e.size===Number($('size').value));
  const adaptive=binding(b,row.living), frozen=binding(b,row.frozen);
  const bars=$('bars'); bars.replaceChildren();
  for(const [label,s] of [['Adaptive',adaptive],['Frozen control',frozen]]) {
    const group=document.createElement('div'),title=document.createElement('span'),bar=document.createElement('div');
    title.textContent=label+' · '+s.whole.toFixed(3)+' combined / '+s.reference.toFixed(3)+' separate · '+(s.deficit*100).toFixed(4)+'% saved';
    bar.className='nu-bar';bar.style.setProperty('--end',(100*(1-s.deficit))+'%');
    group.append(title,bar);bars.append(group);
  }
  const change=(adaptive.deficit-frozen.deficit)*100;
  $('shift').textContent='Adaptation '+(change>0?'raises':'lowers')+' the binding fraction by '+Math.abs(change).toFixed(4)+' percentage points in this box.';
}
function choose(n) {
  b=n;points=shell(b);
  const high=Math.max(...points.map(p=>p.j));
  for(const p of points) {
    const t=p.light=p.j/high;
    const f=Math.min(1,Math.max(0,(t-.72)/.28));
    p.colour='rgb('+Math.round(114+141*f)+','+Math.round(235-16*f)+','+Math.round(246-87*f)+')';
  }
  for(const el of buttons) el.setAttribute('aria-pressed',String(Number(el.dataset.wraps)===b));
  $('name').textContent=shapes[b][0];
  $('guide').textContent=shapes[b][1];
  $('average').textContent='Average stretch '+(points.reduce((s,p)=>s+p.j,0)/points.length).toFixed(4)+'.';
  canvas.setAttribute('aria-label',b+' wraps. '+shapes[b][1]);
  audit(); draw();
}
for(const el of buttons) el.onclick=()=>choose(Number(el.dataset.wraps));
$('wall').onchange=$('size').onchange=audit;
window.addEventListener('physics:lesson',e=>{
  const i=e.detail.index;
  stop();tilt=32;yaw=28;$('view').value=yaw;
  $('raise').checked=i>1; $('audit').open=i>=4;
  $('size').value='32';$('wall').value='PBC';
  choose([2,3,4,2,3,4][i]);
});
choose(2);
fetch(new URL('../../data/physics/nuclei-results.json',import.meta.url)).then(r=>r.json()).then(data=>{
  cells=data.cells; $('loaded').hidden=false; audit();
}).catch(()=>{
  $('success').textContent='The lattice data could not load. The reference maps still work.';
  $('audit').hidden=true;
});
