// Both experiments use the same pair force and local link update.
// Phase increases anticlockwise in radians. A receives +pull, B receives −pull.
// The fixed comparison holds K at the reset value. No link reads a future phase.
import {R0} from '../common.js';

export const dt = .01;
export function bondRate(k, gap) {
  return .65 * (Math.cos(gap) * R0(k) - k / 4);
}
export function clockRates({a,b,k,lead}) {
  const gap = b - a;
  const pull = k * Math.sin(gap);
  const freeA = 1.5, freeB = freeA + lead;
  return {gap, pull, freeA, freeB, a:freeA+pull, b:freeB-pull, change:lead-2*pull};
}
export function advancePair(p, h=dt) {
  const r = clockRates(p);
  p.a += h*r.a;
  p.b += h*r.b;
  if (p.adapt) p.k += h*bondRate(p.k, r.gap);
}
export function ringState(){
  const array = fn=>Array.from({length:12},(_,i)=>fn(i));
  return {
    phase:array(i=>Math.PI/3 + 2.25*Math.sin(.64*i)),
    base:array(i=>1.4+.36*Math.sin(i*4.1)),
    k:array(i=>.7+.36*Math.cos(4*i))
  };
}
export function advanceRing({phase,base,k}, h=dt){
  const rates=base.slice();
  for(let i=0;i<phase.length;i++){
    const j=(i+1)%phase.length, gap=phase[j]-phase[i];
    const pull=k[i]*Math.sin(gap);
    rates[i]+=pull;
    rates[j]-=pull;
    k[i]+=h*bondRate(k[i],gap);
  }
  for(let i=0;i<phase.length;i++)phase[i]+=h*rates[i];
}

// A hidden instrument consumes neither CPU nor simulated time. Only render
// whole solver steps, including on displays with high refresh rates.
export function motion(area, button, step, draw, initiallyPlaying=false) {
  let running=initiallyPlaying, visible=false, previous=0, frame, remainder=0;
  const tick=now=>{
    remainder+=Math.min(.08,(now-previous)/1000);
    previous=now;
    if(remainder>=dt){
      while(remainder>=dt){step();remainder-=dt;}
      draw();
    }
    frame=requestAnimationFrame(tick);
  };
  const set=value=>{
    running=value;
    button.textContent=running?'Pause':'Play';
    cancelAnimationFrame(frame);
    if (running&&visible&&!document.hidden) {
      previous=performance.now();
      frame=requestAnimationFrame(tick);
    }
  };
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;set(running);}).observe(area);
  document.addEventListener('visibilitychange',()=>set(running));
  button.addEventListener('click',()=>set(!running));
  set(running);
  return {set};
}
