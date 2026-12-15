import { N, STEPS, picture, write, getCue, recall, agreement } from './intelligence-model.js';
const $=id=>document.getElementById('intel-'+id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const controls=type=>$('lab').querySelectorAll('[data-intel-'+type+']');
const tau=2*Math.PI;
const fixed=new Map(),rolls=new Map();
let name='tree',cueMode='same',input,cue,source,frames,baseline;
let tick=reduced.matches ? STEPS : 12;
let running=!reduced.matches, visible=false, raf=0, last=0, frac=0;
const ink='#071523',ice='#91e9ec',gold='#ffdb9f';
function disc(c,x,y,r){ c.beginPath();c.arc(x,y,r,0,tau); }
function paint(canvas,hands,large=false,pins=null){
  const c=canvas.getContext('2d'),w=canvas.width,cell=w/(N+1);
  c.clearRect(0,0,w,w);
  c.lineCap='round';
  const centre=i=>cell*(1+i%N), height=i=>cell*(1+Math.floor(i/N));
  if(large){
    c.lineWidth=cell*.038;
    c.strokeStyle='#82b3d521';
    for(let i=0;i<N;i++){
      c.beginPath(); c.moveTo(cell,(i+1)*cell); c.lineTo(w-cell,(i+1)*cell);
      c.moveTo((i+1)*cell,cell); c.lineTo((i+1)*cell,w-cell); c.stroke();
    }
  }
  for(let i=0;i<hands.length;i++){
    const x=centre(i),y=height(i);
    const a=hands[i], u=Math.cos(a), v=Math.sin(a),mag=Math.abs(u);
    const warmer=u>0;
    const rgb=warmer?'255,193,106':'94,218,235';
    const colour=mag<.04?'#759ab0':warmer?gold:ice;
    if(mag>.04){
      const r=cell*(warmer?1.5:.97);
      const halo=c.createRadialGradient(x,y,0,x,y,r);
      halo.addColorStop(0,'rgba('+rgb+','+mag*(warmer ? .48 : .22)+')');
      halo.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=halo; disc(c,x,y,r); c.fill();
    }
    if(large){
      const radius=cell*(.23+.13*Math.max(0,u));
      disc(c,x,y,radius);
      c.fillStyle=ink; c.fill();
      c.fillStyle=mag<.035?'#12273a':'rgba('+rgb+','+mag*(warmer ? .61 : .19)+')';
      c.fill(); c.strokeStyle=colour; c.lineWidth=.03*cell; c.stroke();
      const px=x+u*radius*.78,py=y-v*radius*.78;
      c.strokeStyle=colour; c.lineWidth=.055*cell;
      c.beginPath();c.moveTo(x-.1*cell*u,y+.1*cell*v);c.lineTo(px,py);c.stroke();
      disc(c,px,py,cell*.083);
      c.fillStyle=warmer && mag>.1?'#fff6d0':colour; c.fill();
      if(pins?.[i]) {
        disc(c,x,y,.445*cell);
        c.strokeStyle=ink; c.lineWidth=.15*cell; c.stroke();
        c.strokeStyle='#fff'; c.lineWidth=Math.max(1.6,.076*cell); c.stroke();
      }
    } else if(pins) {
      if(pins[i]) {
        disc(c,x,y,.43*cell);
        c.fillStyle=colour; c.fill();
        c.strokeStyle='#fff'; c.lineWidth=Math.max(.75,.08*cell); c.stroke();
      } else {
        disc(c,x,y,.09*cell); c.fillStyle='#44647b'; c.fill();
      }
    } else {
      disc(c,x,y,cell*(.16+(warmer ? .25 : .10)*mag)); c.fillStyle=colour; c.fill();
    }
  }
}

function showScore(z){
  const v=Math.round(100*agreement(z,input));
  return (v<0?'−':'')+Math.abs(v)+'% match';
}
function draw(){
  const z=frames[tick],b=baseline[tick];
  paint($('field'),z,true,cue); paint($('control'),b,false,cue);
  $('progress').value=tick;
  $('progress').setAttribute('aria-valuetext','Step '+tick+' of '+STEPS);
  $('score').textContent=showScore(z);
  $('fixed').textContent=showScore(b);
  $('play').textContent=running?'Pause':tick===STEPS?'Replay':'Play';
  if(!running) $('live').textContent='Step '+tick+'. Adaptive links '+showScore(z)+'. Fixed control '+showScore(b)+'.';
}
function paintInputs(){
  paint($('picture'),Float64Array.from(input,v=>v===1?0:Math.PI));
  paint($('cue'),frames[0],false,cue);
}
function configure(){
  const exposure=Number($('duration').value);
  $('swap').disabled=!exposure || cueMode==='blank';
  if ($('swap').disabled) $('swap').checked=false;
  source=$('swap').checked ? (name==='tree'?'boat':'tree') : name;
  input=picture(name);
  cue=getCue(cueMode);
  const key=[source,exposure,cueMode].join('/');
  if(!rolls.has(key)) rolls.set(key,recall(write(picture(source),exposure),cue));
  if(!fixed.has(cueMode)) fixed.set(cueMode,recall(write(input,exposure,true),cue,false));
  frames=rolls.get(key);baseline=fixed.get(cueMode);
  for(const b of controls('picture')) b.setAttribute('aria-pressed',String(b.dataset.intelPicture===name));
  for(const b of controls('cue')) b.setAttribute('aria-pressed',String(b.dataset.intelCue===cueMode));
  paintInputs();
  $('pins').hidden=cueMode==='blank';
  $('picture').setAttribute('aria-label','Prepared picture of a '+name);
  $('origin').textContent=exposure?'A '+name+' sets every hand.':'A '+name+' for scoring only.';
  $('clear').textContent=cueMode==='blank'?'All hands start upright.':cueMode==='reverse'?'Reverse all eight pins.':'Pin four gold, four blue.';
  $('cue').setAttribute('aria-label',$('clear').textContent);
  $('reading').textContent=!exposure?'No picture was stored. Every link starts equally strong. Can the cue alone select a picture?':
    cueMode==='blank'?'Without a cue the stored links connect hands pointing the same way. Can any hand start turning?':
    source!==name?'The picture was a '+name+'. The links now come from the '+source+'. Which guides the clocks?':
    cueMode==='reverse'?'Every pin now points the other way. Compare the shape with the sign of its match.':
    'Switch between tree and boat. The eight pinned hands stay the same. What guides the others?';
  draw(); schedule();
}
function schedule(){
  if (!visible || document.hidden || !running) {
    if(raf) cancelAnimationFrame(raf);
    last=raf=0;
  } else if(!raf) raf=requestAnimationFrame(frame);
}
function frame(now){
  raf=0;
  frac+=last?Math.min(125,now-last)*.027:0;
  last=now;
  if(frac>=1){
    tick=Math.min(STEPS,tick+Math.floor(frac)); frac%=1;
    if(tick===STEPS) running=false;
    draw();
  }
  schedule();
}
function seek(n){tick=n; running=false; draw(); schedule();}
$('progress').addEventListener('input',e=>seek(Number(e.target.value)));
$('play').addEventListener('click',()=>{if(tick===STEPS)tick=0;running=!running;draw();schedule();});
$('rewind').addEventListener('click',()=>seek(0));
$('end').addEventListener('click',()=>seek(STEPS));
for(const b of controls('picture')) b.addEventListener('click',()=>{name=b.dataset.intelPicture;running=false;configure();});
for(const b of controls('cue')) b.addEventListener('click',()=>{cueMode=b.dataset.intelCue;running=false;configure();});
for(const id of ['duration','swap']) $(id).addEventListener('change',()=>{running=false;configure();});
window.addEventListener('physics:lesson',e=>{
  const i=e.detail.index;
  tick=i===0?0:STEPS; running=false;
  $('duration').value=i===2?'80':'300';
  $('swap').checked=i===3;name='tree';cueMode=i===4?'reverse':i===5?'blank':'same';
  configure();
});
new ResizeObserver(()=>{
  for (const id of ['field','picture','cue','control']){
    const c=$(id), w=Math.round(c.getBoundingClientRect().width*Math.min(window.devicePixelRatio||1,2.5));
    if(w>0 && c.width!==w)c.width=c.height=w;
  }
  paintInputs(); draw();
}).observe($('lab'));
new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule();}).observe($('lab'));
document.addEventListener('visibilitychange',schedule);
reduced.addEventListener('change',()=>{if(reduced.matches)seek(tick);});
configure();
