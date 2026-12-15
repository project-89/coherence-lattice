import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// Keep the transcript and timed handoffs in the HTML. A video decoder or
// JavaScript is optional for reading the story and opening any experiment.
export function genesisCinema(esc){
  const filePath=fileURLToPath(new URL('../public/media/genesis/film.json',import.meta.url));
  const film=JSON.parse(readFileSync(filePath,'utf8'));
  const {cues}=film;
  const stamp=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,0)).join(':');
  const path=cue=>`{{ROOT}}${esc(cue.url)}`;
  const list=cues.map((c,i)=>`
    <li data-first="${c.firstFrame}" data-ticks="${c.ticks.join(',')}">
      <button type="button" data-seek="${c.start}" aria-label="Find ${esc(c.title)} in the film" hidden>
        <span aria-hidden="true">▷</span> ${stamp(c.start)}${c.start%1?'.5':''}
      </button>
      <div><h3>${esc(c.title)}</h3><p>${esc(c.description)}</p></div>
      <a href="${path(c)}">Open experiment <span aria-hidden="true">↗</span></a>
    </li>`).join('');
  const body=`<header class="film-top">
    <div class="site-corner">
      {{SITE_TOGGLE}}
      <a href="{{ROOT}}/genesis/" class="film-word">Genesis</a>
    </div>
    <nav aria-label="Genesis"><a href="{{ROOT}}/genesis/vision/">The vision</a><a href="{{ROOT}}/genesis/?path=first">Take the journey →</a></nav>
  </header>
  <main id="main-content">
    <div class="screening">
      <div class="movie">
        <video id="movie" aria-label="Genesis, a short film" playsinline controls preload="none"
          poster="{{ROOT}}/images/genesis/light.jpg" data-rate="${film.fps}" width="${film.width}" height="${film.height}"
          src="{{ROOT}}${film.src}" aria-describedby="cue-hint">
          <track label="English" kind="captions" src="{{ROOT}}${film.captions}" srclang="en">
          <a href="{{ROOT}}${film.src}">Download the short film</a>
        </video>
        <div id="film-error" role="status" hidden>This browser couldn’t play the film. Read the scenes below and try any experiment.</div>
      </div>
      <div class="now-showing">
        <div class="film-mark">A film in ${film.duration} seconds</div>
        <h1>Walk into<br> the film.</h1>
        <p id="cue-hint">Pause on a moment you love. Open the experiment at that instant and change what happens next.</p>
        <div class="hand-back">
          <div><span id="current-scene">${esc(cues[0].title)}</span> <span id="film-tick">t ${cues[0].from}</span></div>
          <a class="enter-scene" href="${path(cues[0])}">Open this moment <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </div>
    <section class="continuity">
      <header>
        <h2>Inside the film</h2>
        <p>The first clock, the ocean and the garden belong to one run. The other scenes visit separate models. Each link restores the simulation behind a frame, using the lab’s own camera.</p>
        <p class="film-note">These experiments are preliminary and exploratory. Open Science in each lab for its sources and limits.</p>
      </header>
      <ol class="takes" aria-label="Scenes and visual descriptions">${list}</ol>
    </section>
    <footer><p>${esc(film.audio)}</p>
      <nav aria-label="Downloads and sources">
        <a href="{{ROOT}}${film.src}" download>MP4 · ${(film.bytes/1048576).toFixed(1)} MiB ↓</a>
        <a href="{{ROOT}}${film.captions}" download>Captions ↓</a>
        <a href="{{ROOT}}/media/genesis/film.json">Frame data</a>
        <a href="{{ROOT}}/data/genesis.json">For agents</a>
      </nav></footer>
  </main>`;
  return {filePath,relPath:'genesis/film/index.html',body,meta:{
    title:'Genesis · Walk into the film',subtitle:'Genesis',track:'demos',trackLabel:'Genesis',
    description:'Pause the film and open the experiment at that instant. From one turning hand to a field of waves, a changing bond and a garden.',
    noAmbient:true,noSidebar:true,wide:true,prerequisites:[],scripts:['/js/genesis-film.js']
  }};
}
