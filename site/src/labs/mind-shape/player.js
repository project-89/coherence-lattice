const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const reduced=matchMedia('(prefers-reduced-motion: reduce)');

// All drawing routines use the same logical coordinates across pixel ratios.
// This lets a drag and its keyboard equivalent choose the same initial state.
export function instrument(canvas,size) {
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

export function playback(root,draw,seconds,labels) {
  const play=root.querySelector('[data-play]');
  const reset=root.querySelector('[data-reset]');
  const time=root.querySelector('[data-time]');
  const state={value:0,running:false,started:false};
  let frame=0,prev=0;
  function render() {
    time.value=String(Math.round(state.value*Number(time.max)));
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
  function run(fromButton=false) {
    stop();
    if(state.value>=1) state.value=0;
    state.started=true;
    if(reduced.matches && !(fromButton && labels.manualPlay)) {goto(1);return;}
    state.running=true;
    render();
    frame=requestAnimationFrame(step);
  }
  const restart=()=>{goto(0);run();};
  const pause=()=>{ if(state.running){stop();render();} };
  play.addEventListener('click',()=>state.running ? pause() : run(true));
  time.addEventListener('input',()=>goto(Number(time.value)/Number(time.max)));
  reset.addEventListener('click',()=>goto(0,false));
  reduced.addEventListener('change',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  if('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) pause();
  }).observe(root);
  render();
  return {state,render,run,pause,goto,restart};
}

export function report(element,text) {
  if(element.textContent!==text) element.textContent=text;
}
