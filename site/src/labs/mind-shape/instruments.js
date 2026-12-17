import {TAU, DURATION, response, cloud, globeFrame, flatFrame, returnedAngle, camera, sphere} from './geometry.js';

const $=selector=>document.querySelector(selector);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const half=Math.PI/2;
const rad=Math.PI/180;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function readPalette() {
  const css=getComputedStyle(document.documentElement);
  return Object.fromEntries(['paper','ink','muted','line','a','b','sea','sand','pole'].map(name=>[name,css.getPropertyValue('--'+name).trim()]));
}
let colors=readPalette();

function circle(ctx,x,y,r,fill,stroke,lw=1) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,TAU);
  if(fill) {ctx.fillStyle=fill;ctx.fill();}
  if(stroke) {ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke();}
}

function track(ctx,points,stroke,lw=1,fill=null) {
  if(!points.length) return;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
  if(fill) {ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}
}

function arrow(ctx,[x,y],[xx,yy],color,w) {
  const angle=Math.atan2(yy-y,xx-x),length=Math.hypot(xx-x,yy-y);
  if(length<1) return;
  const h=Math.min(w*3.3,length*.43);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  track(ctx,[[0,0],[length-h*.7,0]],color,w);
  track(ctx,[[length,0],[length-h,h*.54],[length-h*.84,0],[length-h,-h*.54]],null,0,color);
  ctx.restore();
}

// All drawing routines use the same logical coordinates across pixel ratios.
// This lets a drag and its keyboard equivalent choose the same initial state.
function instrument(canvas,size) {
  const ctx=canvas.getContext('2d');
  const begin=()=>{
    const ratio=Math.min(window.devicePixelRatio||1,3);
    const width=Math.max(1,Math.round(canvas.clientWidth*ratio));
    const height=Math.round(width*size[1]/size[0]);
    if(canvas.width!==width||canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
    }
    ctx.setTransform(width/size[0],0,0,height/size[1],0,0);
    ctx.clearRect(0,0,...size);
    ctx.lineCap=ctx.lineJoin='round';
    return ctx;
  };
  return {canvas,begin};
}

function playback(root,draw,seconds,labels) {
  const play=root.querySelector('[data-play]');
  const reset=root.querySelector('[data-reset]');
  const time=root.querySelector('[data-time]');
  const state={value:0,running:false,started:false};
  let frame=0,prev=0;
  function render() {
    time.value=String(Math.round(state.value*1000));
    const label=state.running ? 'Pause' : !state.started ? labels.start :
      state.value>=1 ? labels.replay : 'Continue';
    if(play.textContent!==label) play.textContent=label;
    play.dataset.running=String(state.running);
    reset.disabled=!state.started;
    draw(state);
  }
  function stop() {
    if(frame) cancelAnimationFrame(frame);
    state.running=false;
    frame=prev=0;
  }
  function step(stamp) {
    if(prev) state.value=clamp(state.value+Math.min(70,stamp-prev)/(seconds*1000));
    prev=stamp;
    if(state.value>=1) stop();
    render();
    if(state.running) frame=requestAnimationFrame(step);
  }
  function goto(value,started=true) {
    stop();
    state.started=started;
    state.value=clamp(value);
    render();
  }
  function run() {
    stop();
    if(state.value>=1) state.value=0;
    state.started=true;
    if(reduced.matches) {goto(1);return;}
    state.running=true;
    render();
    frame=requestAnimationFrame(step);
  }
  const pause=()=>{ if(state.running){stop();render();} };
  play.addEventListener('click',()=>state.running ? pause() : run());
  time.addEventListener('input',()=>goto(Number(time.value)/1000));
  reset.addEventListener('click',()=>goto(0,false));
  reduced.addEventListener('change',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  if('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) pause();
  }).observe(root);
  render();
  return {state,render,run,pause,goto};
}

const samples=cloud(560);
const views=['#cloud-a','#cloud-b'].map(id=>instrument($(id),[400,360]));
const pushAngle=$('#push-angle');
const together=$('#same-spin');
const nudgeCaption=$('#nudge-note');

// Pre-render the point density once per palette, size, and ink. Each frame
// then draws the exact translated density and the measured path of its centre.
const textures=new WeakMap();
function density(view,ink) {
  const key=view.canvas.width+ink;
  const cached=textures.get(view);
  if(cached?.key===key) return cached.canvas;
  const tex=document.createElement('canvas');
  tex.width=tex.height=Math.max(400,view.canvas.width);
  const c=tex.getContext('2d');
  c.scale(tex.width/400,tex.width/400);
  const glow=c.createRadialGradient(200,200,0,200,200,168);
  glow.addColorStop(0,ink+'37');
  glow.addColorStop(.54,ink+'12');
  glow.addColorStop(1,ink+'00');
  circle(c,200,200,170,glow);
  for(let i=0;i<samples.length;i++) {
    const [x,y]=samples[i];
    c.globalAlpha=.29+((i*47)%31)/47;
    circle(c,200+42*x,200-42*y,i%9===0?1.35:.82,ink);
  }
  textures.set(view,{key,canvas:tex});
  return tex;
}

function drawCloud(view,state,hand,ink) {
  const ctx=view.begin(),center=[200,180];
  const angle=Number(pushAngle.value)*rad, time=state.value*DURATION;
  const locate=t=>{
    const [x,y]=response(t,hand,angle);
    return [200+42*x,180-42*y];
  };
  const pos=state.started ? locate(time) : center;
  // The frame is a fixed reference, not a physical barrier.
  for(let i=1;i<=4;i++) {
    ctx.globalAlpha=i===4?.75:.47;
    circle(ctx,...center,42*i,null,colors.line,1);
  }
  ctx.globalAlpha=.65;
  for(let j=0;j<72;j++){
    const a=TAU*j/72;
    track(ctx,[165,j%6?168:174].map(r=>[200+r*Math.cos(a),180-r*Math.sin(a)]),colors.muted,j%6?.77:1.28);
  }
  ctx.globalAlpha=1;
  ctx.drawImage(density(view,ink),pos[0]-200,pos[1]-200,400,400);
  if(state.started) {
    const points=Array.from({length:Math.ceil(150*state.value)+1},(_,i)=>locate(Math.min(time,i*DURATION/150)));
    if(points.length>1) {
      track(ctx,points,colors.paper+'cf',6.6);
      track(ctx,points,ink,3.25);
      for(let t=.26;t<time-.14;t+=1.1) {
        arrow(ctx,locate(t-.1),locate(t),ink,4.6);
      }
    }
    track(ctx,[[194,180],[206,180]],colors.ink,1.6);
    track(ctx,[[200,174],[200,186]],colors.ink,1.6);
    circle(ctx,...locate(0),5,colors.paper,ink,2.5);
  } else {
    arrow(ctx,center,locate(0),colors.paper,6.3);
    arrow(ctx,center,locate(0),colors.ink,3.4);
  }
  circle(ctx,...pos,13,ink+'42');
  circle(ctx,...pos,7.6,ink,colors.paper,2.8);
  circle(ctx,...pos,2.6,colors.paper);
}

function report(element,text) {
  if(element.textContent!==text) element.textContent=text;
}

const nudges=playback($('#nudge'),state=>{
  const sign=together.checked ? 1 : -1;
  drawCloud(views[0],state,1,colors.a);
  drawCloud(views[1],state,sign,colors.b);
  report($('#direction-value'),pushAngle.value+'°');
  report($('#motion-a'),state.started && state.value>.01 ? 'Turns left' : 'A');
  report($('#motion-b'),state.started && state.value>.01 ? (sign===1?'Turns left':'Turns right') : 'B');
  const label= !state.started ? 'Two matching clouds. Where will their centres go?' :
    state.value<.01 ? 'Both centres start at the same displaced point.' :
    together.checked ? 'With the same turning rule, the two paths coincide.' :
    state.value<.25 ? 'The same nudge sends the centres around opposite sides.' :
    'The spread stayed the same. The two centres took opposite turns.';
  report(nudgeCaption,label);
  $('#nudge [data-time]').setAttribute('aria-valuetext',state.started ? Math.round(state.value*100)+'% of the response' : 'Before the nudge');
},5.6,{start:'Nudge both',replay:'Nudge again'});

pushAngle.addEventListener('input',()=>{nudges.pause();nudges.render();});
together.addEventListener('change',()=>nudges.render());
for(const {canvas} of views) {
  const locate=event=>{
    const box=canvas.getBoundingClientRect();
    const x=event.clientX-box.left-box.width/2, y=box.top+box.height/2-event.clientY;
    if(Math.hypot(x,y)>6) pushAngle.value=String(Math.round((Math.atan2(y,x)/rad+360)%360));
    nudges.goto(0,false);
  };
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);locate(e);
  });
  canvas.addEventListener('pointermove',e=>{if(canvas.hasPointerCapture(e.pointerId)) locate(e);});
  canvas.addEventListener('pointerup',e=>{
    if(canvas.hasPointerCapture(e.pointerId)){canvas.releasePointerCapture(e.pointerId);nudges.run();}
  });
}

const globe=instrument($('#globe'),[400,390]);
const sheet=instrument($('#sheet'),[400,390]);
const breadth=$('#loop-width');
const backward=$('#backward');
const vectorSum=(p,q,t)=>p.map((x,i)=>x+t*q[i]);
function drawRoute(view,model,progress,width,reverse) {
  const ctx=view.begin(),round=model===globeFrame;
  const center=[200,192],r=156;
  const project=round?camera(width):p=>p;
  const screen=p=>{
    const [x,y]=project(p);
    return [center[0]+r*x,center[1]-r*y];
  };
  const ink=round?colors.a:colors.b;
  const tint=round?colors.sea:colors.sand;
  // Globe meridians stop at the visible horizon. This is an orthographic
  // projection of exact tangent vectors, including at the pole.
  if(round) {
    const grad=ctx.createRadialGradient(150,119,6,180,169,r*1.34);
    grad.addColorStop(0,colors.paper);
    grad.addColorStop(.71,tint);
    grad.addColorStop(1,colors.pole);
    circle(ctx,...center,r,grad,colors.line,1.2);
    ctx.save();
    ctx.beginPath();ctx.arc(...center,r,0,TAU);ctx.clip();
    const graticule=(curve,lw)=>{
      let segment=[];
      for(let i=0;i<=128;i++) {
        const p=curve(i/128);
        if(project(p)[2]>=0) segment.push(screen(p));
        else if(segment.length) {track(ctx,segment,colors.a+'51',lw);segment=[];}
      }
      if(segment.length) track(ctx,segment,colors.a+'51',lw);
    };
    for(let lat=-75;lat<90;lat+=15) graticule(t=>sphere(t*TAU,lat*rad),lat===0?1.6:.8);
    for(let lon=0;lon<360;lon+=15) graticule(t=>sphere(lon*rad,t*Math.PI-half),.8);
    ctx.restore();
    circle(ctx,...center,r,null,colors.a+'80',1.2);
  } else {
    const a=42,b=358;
    track(ctx,[[a,a-8],[b,a-8],[b,b-8],[a,b-8],[a,a-8]],colors.b+'80',1.2,tint);
    for(let i=1;i<12;i++) {
      const at=a+(b-a)*i/12;
      track(ctx,[[a,at-8],[b,at-8]],colors.b+'45',.9);
      track(ctx,[[at,a-8],[at,b-8]],colors.b+'45',.9);
    }
  }
  const point=t=>screen(model(t,width,reverse).p);
  const curve=t=>Array.from({length:181},(_,i)=>point(Math.min(i/180,t)));
  const base=curve(1);
  ctx.setLineDash([4,5]);
  track(ctx,base,ink+'a8',1.8,ink+'16');
  ctx.setLineDash([]);
  track(ctx,curve(progress),ink,3.5);
  for(const i of [1/3,2/3]) circle(ctx,...point(i),4.5,colors.paper,ink,2.3);
  const anchor=model(0,width,reverse);
  const current=model(progress,width,reverse);
  const start=screen(anchor.p), here=screen(current.p);
  if(progress>.002) {
    ctx.globalAlpha=.58;
    arrow(ctx,start,screen(vectorSum(anchor.p,anchor.v,.39)),colors.muted,4.5);
    ctx.globalAlpha=1;
    circle(ctx,...start,5.5,colors.paper,ink,2.6);
  }
  const end=screen(vectorSum(current.p,current.v,.39));
  arrow(ctx,here,end,colors.paper,8);
  arrow(ctx,here,end,colors.ink,5.6);
  circle(ctx,...here,7.2,ink,colors.paper,2.6);
}

function dial(id,frame,t,width,reverse) {
  const angle=returnedAngle(frame,width,reverse);
  const finished=t>=1;
  const el=$(id);
  el.style.setProperty('--angle',finished ? (-angle)+'rad':'0rad');
  el.classList.toggle('away',t>0 && !finished);
  report(el.querySelector('output'), finished ? (Math.round(angle/rad) || 0)+'°' : t>0?'On the way':'Start');
}

const voyage=playback($('#journey'),state=>{
  const w=Number(breadth.value)*rad,rev=backward.checked,t=state.value;
  drawRoute(globe,globeFrame,t,w,rev);
  drawRoute(sheet,flatFrame,t,w,rev);
  dial('#round-angle',globeFrame,t,w,rev);
  dial('#flat-angle',flatFrame,t,w,rev);
  report($('#width-value'),breadth.value+'°');
  const turn=Math.abs(Math.round(returnedAngle(globeFrame,w,rev)/rad));
  const text=t>=1 ? 'Back home. The globe turned the arrow '+turn+'° '+(rev?'clockwise.':'counterclockwise.')+' The flat sheet left it unchanged.' :
    !state.started ? 'Both arrows point east. Carry them around the loops.' :
    ['First leg. Keep the arrow level with the surface.','Second leg. Change course without twisting the arrow.','Last leg. Compare the arrow with its shadow at the start.'][Math.floor(3*t)];
  report($('#travel-note'),text);
  $('#journey [data-time]').setAttribute('aria-valuetext',Math.round(t*100)+'% of the loop');
},6.6,{start:'Carry the arrows',replay:'Carry again'});

breadth.addEventListener('input',()=>{voyage.pause();voyage.render();});
backward.addEventListener('change',voyage.render);
$('#next-corner').addEventListener('click',()=>{
  const t=voyage.state.value;
  voyage.goto(t>=1?0:(Math.floor(t*3+1e-6)+1)/3,t<1);
});

function redraw() {
  colors=readPalette();
  nudges.render();
  voyage.render();
}
const observer = new ResizeObserver(redraw);
for(const item of [...views,globe,sheet]) observer.observe(item.canvas);
new MutationObserver(redraw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
window.addEventListener('resize',redraw);
document.documentElement.classList.add('instruments-ready');
redraw();
