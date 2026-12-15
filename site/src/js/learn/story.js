// Each picture works as a sequence of stills, a film and a scrubbable
// experiment. The ordered list remains a readable walkthrough without JS.
import {makeSoundToggle, makeVoices} from '../common.js';
import {beatVolume, lantern, previewFrame, scenes} from './lanterns.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const lastFrame = (clip,f) => Math.round(clip.start+(clip.end-clip.start)*f);

function bindCanvas(canvas, id, draw, mini=false) {
  const illustration=lantern(canvas,id,mini);
  const resize=()=>{illustration.resize(); draw(illustration);};
  new ResizeObserver(resize).observe(canvas);
  resize();
  return illustration;
}

for (const canvas of document.querySelectorAll('canvas[data-story-preview]')) {
  const id=Number(canvas.dataset.storyPreview);
  const still=art=>art.paint(...previewFrame[id]);
  const art=bindCanvas(canvas,id,still,true);
  const card=canvas.closest('a');
  // Give a curious reader one short preview. No unattended animation loops.
  let request;
  function preview() {
    if (calm.matches) return;
    cancelAnimationFrame(request);
    const stage=id===1?2:previewFrame[id][0];
    const start=performance.now();
    function tick(now) {
      const fraction=Math.min(1,Math.max(0,(now-start)/2700));
      art.paint(stage,lastFrame(scenes[id][stage],fraction));
      if (fraction<1) request=requestAnimationFrame(tick);
    }
    request=requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(request);
    still(art);
  }
  card.addEventListener('pointerenter',e=>{if (e.pointerType==='mouse') preview();});
  card.addEventListener('pointerleave',stop);
  card.addEventListener('focus',preview);
  card.addEventListener('blur',stop);
  calm.addEventListener('change',stop);
}

function lesson(box) {
  const id=Number(box.dataset.lightStory);
  const clips=scenes[id];
  const steps=[...box.querySelectorAll('.light-steps li')];
  const canvas=box.querySelector('canvas');
  const alt=canvas.getAttribute('aria-label');
  const play=box.querySelector('.light-play');
  const back=box.querySelector('.light-back');
  const next=box.querySelector('.light-next');
  const slider=box.querySelector('.light-seek');
  const choices=box.querySelector('.light-choices');
  const initialChoice=choices?.querySelector('[aria-pressed="true"]') || choices?.querySelector('button');
  const caption=box.querySelector('.light-observation');
  const guess=box.querySelector('.light-guess');
  const verdict=box.querySelector('.light-verdict');
  const actions=box.querySelector('.light-actions');
  let stage=0, f=0, lastTime=0, frameRequest=0, visible=false;
  let playing=!calm.matches, voices, sound;
  const isLast=()=>stage===clips.length-1;
  const running=()=>playing && visible && !document.hidden;
  const paint=art=>art.paint(stage,lastFrame(clips[stage],f));
  const illustration=bindCanvas(canvas,id,paint);

  function render() {
    paint(illustration);
    slider.value=Math.round(f*100);
    slider.setAttribute('aria-valuetext',slider.value+'% of '+steps[stage].dataset.title);
    if (sound?.on) {
      const [a,b]=running() ? beatVolume(lastFrame(clips[stage],f)) : [0,0];
      voices.set(0,330,a); voices.set(1,495,stage>0?b:0);
    }
  }

  function playback() {
    if (frameRequest) cancelAnimationFrame(frameRequest);
    lastTime=0;
    frameRequest=running()?requestAnimationFrame(frame):0;
    play.dataset.state=playing?'pause':f===1?'replay':'play';
    play.textContent=playing?'Pause':f===1?'Replay':'Play';
    render();
  }
  function frame(time) {
    const clip=clips[stage];
    if (lastTime) f+=Math.min(time-lastTime,100)/1000/clip.seconds;
    lastTime=time;
    if (f>=1 && clip.loop) f%=1;
    if (f>=1) {
      f=1; playing=false;
      playback();
    } else {
      render();
      frameRequest=requestAnimationFrame(frame);
    }
  }

  function change(index) {
    stage=index;
    const current=steps[stage];
    steps.forEach(step=>step.hidden=step!==current);
    box.dataset.step=String(stage+1);
    back.disabled=stage===0;
    if (stage===0 && box.contains(document.activeElement)) next.focus({preventScroll:true});
    box.querySelector('.light-count').textContent=`Step ${stage+1}/${steps.length}`;
    box.querySelector('.light-name').textContent=current.dataset.title;
    next.textContent=isLast()?'What did we see? ↓':steps[stage+1].dataset.action;
    next.dataset.action=isLast()?'read':'advance';
    if (guess) {
      guess.hidden=!isLast();
      verdict.textContent='';
      canvas.setAttribute('aria-label',isLast() ?
        'The left hand points to the right. The right hand points away from you.' : alt);
    }
    if (choices) {
      choices.hidden=!isLast();
      choose(initialChoice);
    }
    // A reader can play a stopped scene by hand. No motion is required
    // to get the final observation or make the next choice.
    playing=!calm.matches;
    f=playing?0:1;
    playback();
  }

  function choose(button) {
    for (const b of choices.querySelectorAll('button')) {
      b.setAttribute('aria-pressed',String(b===button));
    }
    illustration.setup(button.value);
    caption.textContent=button.dataset.effect;
  }
  guess?.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if (button) verdict.textContent=button.dataset.feedback;
  });
  choices?.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if (!button) return;
    choose(button);
    playing=!calm.matches;
    f=playing?0:1;
    playback();
  });
  play.addEventListener('click',()=>{
    if (f===1) f=0;
    playing=!playing;
    playback();
  });
  next.addEventListener('click',()=>{
    if (!isLast()) return change(stage+1);
    const outcome=document.getElementById('light-result');
    outcome.focus({preventScroll:true});
    outcome.scrollIntoView({block:'start'});
  });
  back.addEventListener('click',()=>change(Math.max(0,stage-1)));
  slider.addEventListener('input',()=>{
    f=Number(slider.value)/100;
    playing=false;
    playback();
  });

  if (id===1) {
    sound=makeSoundToggle(box.querySelector('.light-sound'),{label:'Listen',id:'light-listen'});
    voices=makeVoices(sound,2);
    sound.onChange(on=>{
      if (on) {
        if (f===1) f=0;
        playing=true;
        playback();
      }
    });
  }
  calm.addEventListener('change',()=>{
    if (calm.matches) {playing=false; f=1; playback();}
  });
  document.addEventListener('visibilitychange',playback);
  window.addEventListener('pagehide',()=>{visible=false; playback();});
  window.addEventListener('pageshow', e=>{
    if (!e.persisted) return;
    const rect=box.querySelector('canvas').getBoundingClientRect();
    visible=rect.bottom>0 && rect.top<innerHeight;
    playback();
  });
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    playback();
  }).observe(canvas);
  actions.hidden=false;
  change(0);
}

document.querySelectorAll('[data-light-story]').forEach(lesson);

// A link from a specialist page may point directly into an optional lab.
function openLab() {
  const target=document.getElementById(location.hash.slice(1));
  const panel=target?.closest('details.light-lab,details.light-maths');
  if (!panel) return;
  panel.open=true;
  requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
}
if (document.querySelector('.light-chapter')) {
  openLab();
  window.addEventListener('hashchange',openLab);
}
