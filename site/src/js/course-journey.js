import { coherenceMetrics, R0, makeSoundToggle, makeVoices, setupHiDPICanvas } from './common.js';

const turn = Math.PI * 2;
const { sin, cos } = Math;

// A direct link into a course should open the actual list of lessons.
function revealCourse() {
  const part = document.getElementById(location.hash.slice(1));
  if (part?.matches('details.course-part, details.course-note')) part.open = true;
}
window.addEventListener('hashchange', revealCourse);
document.querySelector('a[href="#drawing-method"]')?.addEventListener('click', () => {
  document.getElementById('drawing-method').open = true;
});
revealCourse();

const canvas = document.querySelector('.course-stage canvas');
const ctx = setupHiDPICanvas(canvas, canvas.width, canvas.height);
const demo = canvas.id === 'chord-drawing' ? makeInterval() : makeField();
const pause = document.querySelector('.course-pause');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !motion.matches;
let visible = false;
let last = 0;
let frame;

function tick(now) {
  if (now - last > 32) {
    demo.draw(Math.min(.08, (now - last) / 1000));
    last = now;
  }
  frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  pause.textContent = playing ? 'Pause motion' : 'Play motion';
  if (visible && !document.hidden && playing) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  demo.audible?.(visible && !document.hidden);
}
demo.draw(0);
pause.hidden = false;
pause.addEventListener('click', () => { playing = !playing; sync(); });
motion.addEventListener('change', () => { playing = !motion.matches; sync(); });
document.addEventListener('visibilitychange', sync);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
sync();

function dot(x, y, size, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, turn);
  ctx.fill();
}

// Geometric illustration of two pure tones. The integer pair determines both
// the audio frequencies and the angular speeds of the slow drawing.
function makeInterval() {
  let a = 2, b = 3, angle = .62;
  const sound = makeSoundToggle(document.querySelector('#chord-audio'), { label: 'Listen', id: 'listen-interval' });
  const voices = makeVoices(sound, 2);
  const audible = active => {
    voices.set(0, 196, active ? .65 : 0);
    voices.set(1, 196 * b / a, active ? .65 : 0);
  };
  sound.onChange(audible);

  const curves = document.createElement('canvas');
  curves.width = canvas.width;
  curves.height = canvas.height;
  const ink = curves.getContext('2d');
  ink.scale(curves.width / 620, curves.height / 480);
  ink.translate(310, 240);
  // A family of counter-rotating hands, all with the same combined reach.
  function trace() {
    ink.clearRect(-310, -240, 620, 480);
    ink.globalCompositeOperation = 'lighter';
    for (let j = -22; j <= 22; j++) {
      const length = 126 + j * 1.6;
      ink.beginPath();
      for (let i = 0; i <= 1000; i++) {
        const t = turn * i / 1000;
        ink.lineTo(length * sin(a * t) - (214 - length) * sin(b * t),
          -length * cos(a * t) - (214 - length) * cos(b * t));
      }
      ink.strokeStyle = j === 0 ? '#ffe4b0' : j > 0 ? '#fec37666' : '#78d6da62';
      ink.lineWidth = j === 0 ? 1.6 : .72;
      ink.stroke();
    }
    ink.lineWidth = .7;
    ink.strokeStyle = '#ecdabc4a';
    for (const radius of [126, 214, 220]) {
      ink.beginPath();
      ink.arc(0, 0, radius, 0, turn);
      ink.stroke();
    }
  }
  function draw(dt) {
    angle = (angle + dt * .95 / a) % turn;
    ctx.clearRect(0, 0, 620, 480);
    ctx.drawImage(curves, 0, 0, 620, 480);
    ctx.save();
    ctx.translate(310, 240);
    const x = 126 * sin(a * angle), y = -126 * cos(a * angle);
    const dx = x - 88 * sin(b * angle), dy = y - 88 * cos(b * angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    ctx.lineTo(dx, dy);
    ctx.strokeStyle = '#fff7dbce';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.shadowColor = '#ffe4a2';
    ctx.shadowBlur = 10;
    dot(0, 0, 3.5, '#fceade');
    dot(x, y, 4, '#9ef5ef');
    dot(dx, dy, 6.5, '#ffda94');
    dot(dx, dy, 3.5, '#fffaf1');
    ctx.restore();
  }

  trace();
  const choices = document.querySelectorAll('[data-interval]');
  const counts = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
  for (const choice of choices) {
    choice.addEventListener('click', () => {
      [a, b] = choice.dataset.interval.split(',').map(Number);
      choices.forEach(other => other.setAttribute('aria-pressed', String(choice === other)));
      const first = a === 1 ? 'One turn meets ' : a === 2 ? 'Two turns meet ' : 'Three turns meet ';
      document.querySelector('#chord-reading').textContent =
        first + counts[b] + '. Count the ' + counts[a + b] + ' petals.';
      audible(true);
      trace();
      draw(0);
    });
  }
  return { draw, audible };
}

function makeField() {
  const slider = document.querySelector('#wave-pattern');
  const hint = document.querySelector('#wave-hint');
  const waveHint = hint.textContent;
  const size = 33;
  const phase = new Float64Array(size * size);
  const rate = new Float64Array(phase.length);
  const edges = [];
  // Match the open square grid used by coherenceMetrics, one bond per pair.
  for (let i = 0; i < phase.length; i++) {
    if ((i + 1) % size) edges.push({ i, j: i + 1 });
    if (i + size < phase.length) edges.push({ i, j: i + size });
  }
  const meters = document.querySelectorAll('.wave-scales meter');
  const h = 1 / 60;
  let elapsed = 0;
  function initialise() {
    const p = slider.valueAsNumber / 50;
    let seed = 102;
    for (let i = 0; i < phase.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const noise = turn * (seed / 2 ** 32 - .5);
      const wave = turn * ((i % size) / size + .26 * Math.floor(i / size) / size - .5);
      phase[i] = p <= 1 ? wave + (1 - p) * noise : (2 - p) * wave;
    }
    for (const edge of edges) edge.k = 1;
    elapsed = 0;
    slider.setAttribute('aria-valuetext', p < 1 ? Math.round((1 - p) * 100) + '% scatter' :
      p === 1 ? 'Wave' : Math.round((p - 1) * 100) + '% towards unison');
    if (p === 2) hint.textContent = 'All the lights rise together. The field still pulses, but where did the wave go?';
    else if (p > 1.2) hint.textContent = 'The lights start closer together in their cycles. Can you still see a crest pass?';
    else if (p < .8) hint.textContent = 'The lights start out of time. Watch for neighbours that fall into step as they move.';
    else hint.textContent = waveHint;
    draw(0);
  }
  function step() {
    rate.fill(1.25);
    for (const edge of edges) {
      const { i, j, k } = edge;
      const d = phase[j] - phase[i];
      const pull = .17 * k * sin(d);
      rate[i] += pull;
      rate[j] -= pull;
      // Coherent Learning Rule, η = .8, r = 6. Rates use the pre-step K.
      edge.k += h * .8 * (R0(k) * cos(d) - k / 3);
    }
    for (let i = 0; i < phase.length; i++) phase[i] += h * rate[i];
  }
  function draw(dt) {
    elapsed += dt;
    while (elapsed >= h) { step(); elapsed -= h; }
    ctx.clearRect(0, 0, 620, 450);
    const { Ipos, rho, C } = coherenceMetrics(phase, size);
    [Ipos, rho, C].forEach((value, i) => {
      meters[i].value = value;
      const text = meters[i].value.toFixed(2);
      if (meters[i].nextElementSibling.textContent !== text) meters[i].nextElementSibling.textContent = text;
    });
    // Perspective view. Rows recede into the distance. The height and
    // brightness encode the same phase, leaving each site's base fixed.
    for (let j = 0; j < size; j++) {
      const depth = j / (size - 1);
      const extent = 185 + 76 * depth;
      const base = 107 + 233 * depth;
      const rise = 60 + 28 * depth;
      ctx.beginPath();
      for (let i = 0; i < size; i++) {
        const x = 310 + extent * (2 * i / (size - 1) - 1);
        const c = cos(phase[j * size + i]);
        ctx.lineTo(x, base - rise * c);
      }
      ctx.strokeStyle = 'rgba(118, 201, 215, ' + (.16 + .24 * depth) + ')';
      ctx.lineWidth = .95;
      ctx.stroke();
      for (let i = 0; i < size; i++) {
        const x = 310 + extent * (2 * i / (size - 1) - 1);
        const c = cos(phase[j * size + i]);
        const y = base - rise * c;
        const r = (1.1 + .95 * depth) * (1.15 + c * .6);
        if (c > .7) dot(x, y, 3 * r, 'rgba(255,177,64,' + (c - .7) * .28 + ')');
        dot(x, y, r, c > .7 ? '#ffe1a3' : c > 0 ? '#d7b990' : '#69b8c8');
      }
    }
  }
  slider.addEventListener('input', initialise);
  document.querySelector('#wave-reset').addEventListener('click', () => {
    slider.value = 50;
    initialise();
  });
  initialise();
  return { draw };
}

const findLesson = document.getElementById('find-lesson');
if (findLesson) {
  const courses = [...document.querySelectorAll('.course-part')];
  const normalize = s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g,'').replace(/[-–]/g,' ');
  const records = courses.map(part=>({
    part, terms: normalize(part.querySelector('summary').textContent),
    rows:[...part.querySelectorAll('li')].map(el=>[el,normalize(el.textContent+' '+el.dataset.topics)])
  }));
  const expand = document.getElementById('expand-courses');
  const count = document.getElementById('lesson-count');
  const none = document.getElementById('no-lessons');
  const before = new Set();
  let searching = false;
  const visible = ()=>courses.filter(el=>!el.hidden);
  function state() {
    const parts = visible();
    const open = parts.every(part=>part.open);
    expand.hidden = !parts.length;
    expand.textContent = open ? 'Collapse all' : 'Show all lessons';
    expand.setAttribute('aria-expanded',String(open));
  }
  function filter() {
    const query = normalize(findLesson.value).trim();
    if (!searching && query) {
      before.clear();
      for (const part of courses) if (part.open) before.add(part.id);
    }
    let total = 0;
    for (const {part,terms,rows} of records) {
      let found = 0;
      for (const [row, text] of rows) {
        row.hidden = !query.split(/\s+/).every(word=>terms.includes(word)||text.includes(word));
        if (!row.hidden) found++;
      }
      total += found;
      part.hidden = !found;
      if (query) part.open = Boolean(found);
      else if (searching) part.open = before.has(part.id);
    }
    none.hidden = total!==0;
    count.textContent = total===1?'1 lesson': total+' lessons';
    searching = Boolean(query);
    state();
  }
  courses.forEach(part=>part.addEventListener('toggle',state));
  expand.addEventListener('click',()=>{
    const open = !visible().every(part=>part.open);
    visible().forEach(part=>{part.open=open;});
    state();
  });
  findLesson.addEventListener('input',filter);
  none.querySelector('button').addEventListener('click',()=>{findLesson.value='';filter();findLesson.focus();});
  window.addEventListener('hashchange',()=>{
    const next = document.getElementById(location.hash.slice(1));
    if (!courses.includes(next)) return;
    findLesson.value='';filter();next.open=true;next.scrollIntoView();
  });
  document.querySelector('.syllabus-tools').hidden=false;
  filter();
}
