// The edit can skip or hold ticks. Follow the actual source tick list,
// including at a cut. Video time never stands in for physical time.
import {installSiteMenu} from './genesis/site-menu.js';
const movie=document.getElementById('movie');
installSiteMenu(()=>movie.pause());
const name=document.getElementById('current-scene');
const tick=document.getElementById('film-tick');
const enter=document.querySelector('.enter-scene');
const cues=Array.from(document.querySelectorAll('.takes li'),element=>({
  element,first:+element.dataset.first,ticks:element.dataset.ticks.split(',').map(Number),
  url:element.querySelector('a').getAttribute('href'),label:element.querySelector('h3').textContent
}));
let cue,current=-1,presented=null;
async function prepareFilm(){
  // Small static hosts may answer Range requests with the whole video.
  // A blob then supplies seekable local bytes. Real range-serving hosts
  // can stream on demand. Neither path needs a media service.
  if(location.protocol==='file:'){movie.preload='metadata';return;}
  const source=movie.src;
  try{
    const response=await fetch(source,{headers:{Range:'bytes=0-0'}});
    if(response.status===200){
      const blob=await response.blob();
      const at=movie.currentTime,resume=!movie.paused;
      const local=URL.createObjectURL(blob);
      movie.src=local;
      // The bytes are already local. Reading just the headers would abort
      // playback provisioning halfway through this in-memory resource.
      movie.preload='auto';
      if(at)movie.currentTime=at;
      if(resume)await movie.play();
      return;
    }else if(response.status===206)await response.arrayBuffer();
  }catch{/* Keep native video playback when the host declines the probe. */}
  movie.preload='metadata';
}
// Keep the poster still and the movie off the wire until the visitor
// approaches playback or chooses a chapter. Touch, mouse and keyboard
// share a single request, even when the server has no byte ranges.
let pending;
const prepare=()=>pending??=prepareFilm();
for(const event of ['pointerdown','focus','play'])
  movie.addEventListener(event,prepare,{once:true});
function follow(t) {
  const n=Math.max(0,Math.floor(t*Number(movie.dataset.rate)+1e-5));
  const next=cues.findLast(c=>c.first<=n);
  const at=next.ticks[Math.min(next.ticks.length-1,n-next.first)];
  if(cue===next&&at===current)return;
  if(next!==cue){
    cue?.element.removeAttribute('aria-current');
    name.textContent=next.label;
    next.element.setAttribute('aria-current','true');
    cue=next;
  }
  current=at;
  enter.setAttribute('href',next.url.replace(/\btick=\d+/,'tick='+at));
  tick.textContent='t '+at;
}
follow(0);
if(movie.requestVideoFrameCallback){
  function displayed(_,frame){
    presented=frame.mediaTime;
    if(!movie.seeking)follow(presented);
    movie.requestVideoFrameCallback(displayed);
  }
  movie.requestVideoFrameCallback(displayed);
}else movie.addEventListener('timeupdate',()=>follow(movie.currentTime));
movie.addEventListener('seeking',()=>{presented=null;});
movie.addEventListener('seeked',()=>follow(presented??movie.currentTime));
movie.addEventListener('pause',()=>follow(presented??movie.currentTime));
movie.addEventListener('ended',()=>follow(movie.duration));
enter.addEventListener('click',()=>{movie.pause();follow(presented??movie.currentTime);});
const unavailable=()=>{
  document.getElementById('film-error').hidden=false;
  for(const button of document.querySelectorAll('[data-seek]'))button.hidden=true;
};
for(const button of document.querySelectorAll('[data-seek]')){
  button.hidden=false;
  button.addEventListener('click',async()=>{
    await prepare();
    // A chapter button leaves the image still for inspection.
    movie.pause();
    // Land inside the new frame. A seek exactly on the cut can leave
    // both captions visible while a player is paused.
    const t=+button.dataset.seek+.25/Number(movie.dataset.rate);
    movie.currentTime=t;
    follow(t);
    movie.focus({preventScroll:true});
    movie.scrollIntoView({block:'center'});
  });
}
movie.addEventListener('error',unavailable);
if(movie.error)unavailable();
