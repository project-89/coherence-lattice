import { newField, advance, ripple, traceLoop, defects, WIDTH, HEIGHT } from './particles-model.js';
import { renderer, loopReading } from './particles-renderer.js';

const get = name => document.getElementById('ptcl-' + name);
const root = get('lab'), canvas = get('field'), view = renderer(canvas, get('clock'));
const scenes = root.querySelectorAll('[data-ptcl-scene]');
const targets = root.querySelectorAll('[data-ptcl-target]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const W = WIDTH-1, H = HEIGHT-1;
const limits = {pair:80, wave:50, birth:32, collision:40};
const hints = {
  pair:'Follow the gold dot anticlockwise. Compare the hand on the left and right loops, then circle both.',
  wave:'Watch the wave spread. Pause it, then place a small loop on the bright rim. Does the hand turn all the way round?',
  birth:'A push has been prepared. Play to the first pause, then circle each new core. Play again to see how long the pair lasts.',
  collision:'Watch the core count as the pair closes in. Compare the reading around both before and after they meet.'
};
const probe = {x:W/2,y:H/2,r:14};
let field, cores, target, loop, running, tracing, progress;
let visible = false, last = 0, ticks = 0, raf = 0;
const clamp = (x,min,max) => Math.max(min,Math.min(max,x));

function schedule() {
  const active = visible && !document.hidden && (running || tracing);
  if (active && !raf) raf = requestAnimationFrame(frame);
  if (!active) {
    if (raf) cancelAnimationFrame(raf);
    last = raf = 0;
  }
}

function controls() {
  get('play').textContent = running ? 'Pause field' : field.time >= limits[field.scene] ? 'Replay field' : 'Play field';
  get('trace').textContent = tracing ? 'Pause trace' : 'Trace loop';
  get('ripple').disabled = get('step').disabled = field.time >= limits[field.scene];
  schedule();
}

function draw() {
  view.draw(probe,loop,progress);
  const read = loopReading(loop,progress);
  get('progress').value = Math.round(progress*1000);
  get('progress').setAttribute('aria-valuetext',Math.round(progress*100)+'% round the loop, '+
    (read ? read.turns.toFixed(2)+' turns so far' : 'uncertain reading'));
}

function measure(announce=false) {
  const b = probe.r+0.02;
  probe.x = clamp(probe.x,b,W-b);
  probe.y = clamp(probe.y,b,H-b);
  loop = traceLoop(field,probe.x,probe.y,probe.r);
  const q = loop.charge;
  get('winding').textContent = q === null ? 'Unclear' :
    (q > 0 ? '+' : q < 0 ? '−' : '') + Math.abs(q) + (Math.abs(q)===1 ? ' turn' : ' turns');
  const inside = cores.filter(p=>Math.hypot(p.x-probe.x,p.y-probe.y)<probe.r).length;
  get('summary').textContent = q === null ? 'Near a core, the angle can be hard to read. Resize the loop.' :
    q === 0 ? inside > 1 ? 'Opposite turns cancel inside this loop.' : 'The hand makes no net turn.' :
    q > 0 ? 'The hand winds anticlockwise.' : 'The hand winds clockwise.';
  get('trace').disabled = get('progress').disabled = q === null;
  if (q===null) tracing=false;
  for (const button of targets) {
    button.disabled = cores.length!==2;
    button.setAttribute('aria-pressed',String(target===button.dataset.ptclTarget));
  }
  get('radius').value = probe.r;
  if (announce) get('live').textContent = get('count').textContent + '. ' + get('winding').textContent + '. ' + get('summary').textContent;
  draw();
  controls();
}

function follow(fit) {
  if (!target || cores.length!==2) return;
  const [l,r] = cores;
  const distance = Math.hypot(r.x-l.x,r.y-l.y);
  const c = target==='both' ? {x:(l.x+r.x)/2,y:(l.y+r.y)/2} : target==='left' ? l : r;
  probe.x=c.x; probe.y=c.y;
  if (fit) {
    const radius = target==='both' ? distance/2+7 : Math.min(14,distance*0.65);
    probe.r=clamp(Math.round(radius*2)/2,3,38);
  }
}

function update(announce=false) {
  const previous = cores?.length;
  cores = defects(field).sort((a,b)=>a.x-b.x);
  if (cores.length===0 && target!=='both') target=null;
  follow(false);
  get('count').textContent = cores.length+(cores.length===1?' core':' cores');
  get('time').textContent = 't = '+field.time.toFixed(2);
  let weak=1;
  for (let i=0;i<field.kx.length;i++) weak=Math.min(weak,field.kx[i],field.ky[i]);
  get('link').textContent=weak.toFixed(3);
  view.backdrop(field,cores);
  measure(announce || previous!==cores.length);
}

function start(scene,autoplay=false) {
  field=newField(scene,get('adaptive').checked);
  target = scene==='wave'?null:scene==='pair'?'left':'both';
  Object.assign(probe,{x:W/2,y:H/2,r:scene==='pair'?14:scene==='collision'?23:16});
  last=ticks=progress=0;
  running=autoplay;
  tracing=false;
  get('instruction').textContent=hints[scene];
  for (const button of scenes) button.setAttribute('aria-pressed',String(button.dataset.ptclScene===scene));
  update(true);
}

function frame(now) {
  raf=0;
  const elapsed=last ? Math.min(0.125,(now-last)/1000) : 0;
  last=now;
  if (running) {
    ticks+=elapsed*24;
    if (ticks>=1) {
      while (ticks>=1 && running) {
        ticks--;
        advance(field);
        if ((field.scene==='birth' && field.time===7) || field.time>=limits[field.scene]) running=false;
      }
      update(!running);
    }
  } else if (tracing) {
    progress=Math.min(1,progress+elapsed/5.6);
    if (progress>=1) { tracing=false; controls(); }
    draw();
  }
  schedule();
}

for (const btn of scenes) btn.addEventListener('click',()=>{
  const s=btn.dataset.ptclScene;
  start(s,s!=='pair' && !reduced.matches);
});
for (const btn of targets) btn.addEventListener('click',()=>{
  running=false; target=btn.dataset.ptclTarget;
  progress=0; tracing=!reduced.matches;
  follow(true); measure(true);
});
get('play').addEventListener('click',()=>{
  if (field.time>=limits[field.scene]) return start(field.scene,true);
  tracing=false; progress=ticks=0; running=!running; draw(); controls();
});
get('step').addEventListener('click',()=>{
  running=tracing=false; progress=ticks=0; advance(field); update(true);
});
get('reset').addEventListener('click',()=>start(field.scene));
get('adaptive').addEventListener('change',()=>start(field.scene));
function disturb() {
  running=tracing=false; progress=0;
  ripple(field,probe.x+0.45*probe.r,probe.y-0.45*probe.r);
  get('instruction').textContent='A patch of hands has turned. Trace the loop again, then play the field to release the ripple.';
  update(true);
}
get('ripple').addEventListener('click',disturb);
get('trace').addEventListener('click',()=>{
  running=false; tracing=!tracing; if (progress>=1) progress=0; draw(); controls();
});
get('progress').addEventListener('input',e=>{
  tracing=running=false; progress=Number(e.target.value)/1000; draw(); controls();
});
get('radius').addEventListener('input',e=>{
  running=tracing=false; progress=0; probe.r=Number(e.target.value); measure(true);
});
function move(x,y) {
  running=tracing=false; target=null; progress=0;
  probe.x=x; probe.y=y; measure(true);
}
function position(e) {
  const r=canvas.getBoundingClientRect();
  move(W*(e.clientX-r.left)/r.width,H*(e.clientY-r.top)/r.height);
}
canvas.addEventListener('pointerdown',e=>{
  if (!e.isPrimary || e.button!==0) return;
  canvas.setPointerCapture(e.pointerId); position(e);
});
canvas.addEventListener('pointermove',e=>{ if(canvas.hasPointerCapture(e.pointerId)) position(e); });
canvas.addEventListener('keydown',e=>{
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!d || e.altKey || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  const step=e.shiftKey ? 5 : 1;
  move(probe.x+step*d[0],probe.y+step*d[1]);
});

window.addEventListener('physics:lesson',e=>{
  const i=e.detail.index, scene=['pair','wave','birth','pair','collision','pair'][i];
  if (scene) start(scene);
});
start('pair');
tracing=!reduced.matches;
controls();
new ResizeObserver(()=>{view.resize(); view.backdrop(field,cores); draw();}).observe(canvas.parentElement);
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting; schedule();
}).observe(canvas);
document.addEventListener('visibilitychange',schedule);
reduced.addEventListener('change',()=>{if(reduced.matches){tracing=running=false; controls();}});
