import {ocean,advance,inspect,disturb,setSpread,angularSpeed,clamp,wrap,departures} from './ocean-model.js';
import {render} from './ocean-draw.js';

const $=id=>document.getElementById('oc-'+id);
const section=document.getElementById('ocean'),canvas=$('sea');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const camera=render(canvas);
const view={arm:'live',focus:0,zoom:false,flat:false,mark:false};
const arms=section.querySelectorAll('[data-oc-arm]');
let pair, running=!reduced.matches, visible=false, raf=0, last=0;
let pointer=null, lastSite=-1, lastStamp=0;
let context,voices=[],volume,enabled=false;
const label=(button,text)=>{button.setAttribute('aria-label',text);button.title=text;};
const listening=()=>enabled && view.zoom && running && visible && !document.hidden;
const activeField=()=>view.arm==='fixed'?pair.fixed:pair.live;

function pitch(){
  if(!listening() || !volume)return;
  const field=activeField(),i=view.focus;
  const speeds=[angularSpeed(field,i),view.arm==='difference'?
    angularSpeed(pair.fixed,i):angularSpeed(field,inspect(field,i).other)];
  voices.forEach((osc,j)=>osc.frequency.setTargetAtTime(220+4*(speeds[j]-1.32),context.currentTime,.045));
}
function sound(){
  if(volume)volume.gain.setTargetAtTime(listening() ? .044 : 0,context.currentTime,.024);
  $('audio').setAttribute('aria-pressed',String(enabled));
  $('audio').querySelector('span').textContent=enabled?'Mute':'Hear pair';
  label($('audio'),enabled?'Mute the tones':'Hear pair');
  pitch();
}
$('audio').hidden=!window.AudioContext;
$('audio').addEventListener('click',async()=>{
  try{
    if(!context){
      context=new AudioContext();
      volume=context.createGain();volume.gain.value=0;volume.connect(context.destination);
      voices=[0,1].map(()=>{
        const voice=context.createOscillator();voice.type='sine';
        voice.connect(volume);voice.start();return voice;
      });
    }
    await context.resume();
    enabled=!enabled;
    if(enabled) running=true;
    controls();
  }catch {
    enabled=false;sound();$('audio').hidden=true;
    $('live').textContent='Audio unavailable. The field can still run silently.';
  }
});

function hint(){
  let message;
  if(view.zoom){
    message=pair.scene==='level' && view.arm!=='difference'?'Gold halos mark hands that differ from an untouched clock. Press Step.':
      view.arm==='difference'?'Coral hands show the fixed copy. Gold marks the selected clock.':
      'Tap to turn a hand. Arrow keys select a clock without changing it.';
  }else if(view.arm==='difference'){
    message='Warm points show where the two copies disagree. Brighter means a wider angle gap.';
  }else if(view.arm==='fixed'){
    message='The same start and touches, with every link held at its initial strength.';
  }else if(pair.scene==='level'){
    message='The hands agree. Tap to disturb them, then zoom in to follow the change.';
  }else if(pair.scene==='scatter'){
    message='We scattered the starting angles. Can you see neighbours settling together?';
  }else if(pair.scene==='twins'){
    message='Two opposite windings are here from the start. Follow a crest as it turns.';
  }else message='Drag through the lights. Each clock feels only its neighbours.';
  $('hint').textContent=message;
}

function schedule(){
  if(!visible || document.hidden || !running){
    if(raf)cancelAnimationFrame(raf);
    last=raf=0;
  }else if(!raf)raf=requestAnimationFrame(frame);
}
function controls(){
  section.dataset.playing=String(running);
  section.dataset.zoom=String(view.zoom);
  section.dataset.arm=view.arm;
  label($('play'),running?'Pause':'Play');
  $('zoom').setAttribute('aria-pressed',String(view.zoom));
  $('zoom').querySelector('span').textContent=view.zoom?'Zoom out':'Zoom in';
  $('zoom').title=view.zoom?'Return to all clocks':'Inspect nearby clocks';
  $('flat').disabled=view.zoom || view.arm==='difference';
  $('flat').setAttribute('aria-pressed',String(!view.zoom && (view.flat || view.arm==='difference')));
  $('flat').title=view.zoom?'Zoom out to change projection':view.arm==='difference'?
    'Difference always uses an overhead view':view.flat?'Return to waves':'Look straight down';
  $('meter').hidden=!view.zoom;
  $('brush').disabled=view.zoom;
  $('spread').disabled=pair.scene==='level';
  $('spread-val').textContent=pair.scene==='level'?'Uniform':Number($('spread').value).toFixed(2);
  $('speed-note').textContent=view.zoom?'Zoom selects a single clock. Zoom out to paint a wider brush.':
    pair.scene==='level'?'In unison supplies identical speeds. Choose another pattern to vary them.':
    'Speed and touch change the next interaction. Both fields receive the same input.';
  for(const b of arms)b.setAttribute('aria-pressed',String(b.dataset.ocArm===view.arm));
  if(!view.zoom)enabled=false;
  hint(); sound(); schedule();
}

function draw(){
  const submitted=camera.draw(pair,view);
  if(submitted && canvas.dataset.drawn!==String(submitted))canvas.dataset.drawn=String(submitted);
  const f=activeField(), q=view.focus;
  $('ticks').textContent=f.ticks.toLocaleString('en-GB');
  if(view.zoom){
    const e=inspect(f,q);
    $('cell').textContent=(q%pair.n+1)+' × '+(1+Math.floor(q/pair.n));
    $('link').textContent=e.strength.toFixed(3);
    $('pull').textContent=e.pull.toFixed(3);
  }
  const angle=Math.abs(wrap(pair.live.phase[q]-pair.fixed.phase[q]))*180/Math.PI;
  $('reading').textContent=view.arm==='difference'?
    (view.mark||view.zoom?'Selected':'Centre')+' gap '+angle.toFixed(2)+'°':
    pair.scene==='level'?'Changed · '+departures(pair,f).toLocaleString('en-GB'):
    view.zoom?(view.arm==='live'?'Adaptive':'Fixed')+' · '+(pair.live.w+' × '+pair.live.h):
    view.flat?'Overhead':'Height follows phase';
  pitch();
}

function start(){
  pair=ocean({n:Number($('scale').value),strength:Number($('strength').value),
    scene:$('scene').value,spread:Number($('spread').value)});
  view.focus=(pair.n+1)*(pair.n>>1);
  view.mark=false; last=0;
  $('count').textContent=pair.live.count.toLocaleString('en-GB');
  controls();draw();
}
function frame(time){
  raf=0;
  // Redraw after every numerical step. Keep the step size fixed even when
  // a device cannot sustain the target rate. No hidden catch-up on return.
  if(!last || time-last>31){
    last=time;
    advance(pair);draw();
  }
  schedule();
}
function toggle(){
  running=!running; controls();
  if(!running)announce();
}
function announce(){
  $('live').textContent='Step '+pair.live.ticks+'. '+$('hint').textContent+
    (view.zoom?' Clock '+$('cell').textContent+', link '+$('link').textContent+', pull '+$('pull').textContent+'.':'');
}
$('play').addEventListener('click',toggle);
$('step').addEventListener('click',()=>{
  running=false;controls();advance(pair);draw();announce();
});
$('reset').addEventListener('click',()=>{running=false;start();announce();});
for(const button of arms) button.addEventListener('click',()=>{
  view.arm=button.dataset.ocArm;controls();draw();announce();
});
$('scene').addEventListener('change',()=>{
  view.arm='live';view.zoom=false;view.flat=false;start();announce();
});
for(const id of ['scale','strength']) $(id).addEventListener('change',()=>{start();announce();});
$('spread').addEventListener('input',()=>{
  setSpread(pair,Number($('spread').value));controls();draw();
});
$('zoom').addEventListener('click',()=>{
  view.zoom=!view.zoom;view.mark=true;
  controls();draw();announce();
  if(view.zoom) canvas.focus({preventScroll:true});
});
$('flat').addEventListener('click',()=>{view.flat=!view.flat;controls();draw();});
function panel(open){
  $('panel').hidden=!open;
  $('config').setAttribute('aria-expanded',String(open));
  if(open)$('scale').focus({preventScroll:true});
}
$('config').addEventListener('click',()=>panel($('panel').hidden));
$('close').addEventListener('click',()=>{panel(false);$('config').focus({preventScroll:true});});
section.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !$('panel').hidden){
    e.preventDefault();panel(false);$('config').focus({preventScroll:true});
  }
});
section.addEventListener('pointerdown',e=>{
  if(!$('panel').hidden && !$('panel').contains(e.target) && !$('config').contains(e.target)){
    panel(false);
    if(e.target===canvas)e.stopPropagation();
  }
},true);
$('full').hidden=!document.fullscreenEnabled;
$('full').addEventListener('click',async()=>{
  try{
    if(document.fullscreenElement===section)await document.exitFullscreen();
    else await section.requestFullscreen();
  }catch{ $('live').textContent='Full screen is unavailable in this browser.'; }
});
document.addEventListener('fullscreenchange',()=>{
  label($('full'),document.fullscreenElement===section?'Leave full screen':'Enter full screen');
});

function brush(e){
  const box=canvas.getBoundingClientRect();
  const i=camera.nearest(e.clientX-box.left,e.clientY-box.top);
  if(i===lastSite)return;
  lastSite=i;view.focus=i;view.mark=true;
  const tool=$('brush').value;
  const radius=view.zoom || tool==='single'?0:Math.max(3,pair.n*(tool==='wide' ? .115 : .047));
  disturb(pair,i,radius);
  lastStamp=e.timeStamp;
  draw();
}
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;lastSite=-1;
  brush(e);
});
canvas.addEventListener('pointermove',e=>{
  if(pointer===e.pointerId && !view.zoom && e.timeStamp-lastStamp>=28)brush(e);
});
canvas.addEventListener('lostpointercapture',()=>{pointer=null;lastSite=-1;});
canvas.addEventListener('keydown',e=>{
  if(e.altKey || e.metaKey || e.ctrlKey)return;
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(dir){
    const n=pair.n,d=e.shiftKey?8:1;
    view.focus=clamp(view.focus%n+d*dir[0],0,n-1)
      +n*clamp(Math.floor(view.focus/n)+d*dir[1],0,n-1);
  }else if(e.key==='Enter')disturb(pair,view.focus);
  else if(e.key===' '){e.preventDefault();toggle();return;}
  else return;
  e.preventDefault();view.mark=true;draw();announce();
});

for(const b of document.querySelectorAll('[data-oc-try]'))b.addEventListener('click',()=>{
  const activity=b.dataset.ocTry,nudge=activity==='nudge';
  $('scale').value=nudge?'64':'256';$('strength').value='1';
  $('scene').value=nudge?'level':'scatter';$('spread').value='0.35';
  $('brush').value=nudge?'single':'small';
  view.zoom=nudge;view.flat=!nudge;view.arm=activity==='compare'?'difference':'live';
  running=false;panel(false);start();
  if(nudge){disturb(pair,view.focus);draw();}
  announce();canvas.focus({preventScroll:true});
  section.scrollIntoView({block:'start',behavior:'instant'});
});

start();
new ResizeObserver(()=>{camera.resize();draw();}).observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sound();schedule();}).observe(section);
document.addEventListener('visibilitychange',()=>{sound();schedule();});
reduced.addEventListener('change',()=>{if(reduced.matches){running=false;controls();}});
window.addEventListener('pagehide',()=>{enabled=false;sound();});
