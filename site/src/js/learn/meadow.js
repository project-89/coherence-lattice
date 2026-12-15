import { R0 } from '../common.js';

// Small geometric graph with reciprocal adaptive edges. The landscape is a
// fixed illustration. The cycles of the lights are integrated independently.
const sky = document.querySelector('#meadow-sky');
const ctx = sky.getContext('2d');
const scenery = document.createElement('canvas');
const join = document.querySelector('#meadow-join');
const pause = document.querySelector('#meadow-pause');
const note = document.querySelector('#meadow-description');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const { sin, cos, exp } = Math;
let seed = 8274;
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
const lights = Array.from({ length: 154 }, () => ({
  x: random(), y: random(), speed: 3.4 + (random() - .5) * 1.2,
  phase: random() * tau, size: .45 + 1.25 * random() ** 2, drift: random() * tau,
}));
const edges = [];
lights.forEach((a, i) => {
  for (const b of lights.slice(i + 1)) {
    if (Math.hypot(a.x - b.x, a.y - b.y) < .184) edges.push({ a, b, k: 1.2 });
  }
});

let linked = false;
let time = 0;
const dt = 1 / 60;

function step() {
  time += dt;
  for (const a of lights) a.velocity = a.speed;
  if (linked) {
    for (const edge of edges) {
      const { a, b, k } = edge;
      const delta = b.phase - a.phase;
      const flow = .34 * k * sin(delta);
      a.velocity += flow;
      b.velocity -= flow;
      // Unforced CLR, r=6, eta=0.7. Use pre-step phases for all edges.
      edge.k += dt * .7 * (R0(k) * cos(delta) - k / 3);
    }
  }
  for (const a of lights) a.phase += dt * a.velocity;
}

let w, h, scale;

// Paint only on resize. A seeded landscape keeps hills and grass still.
function backdrop() {
  const c = scenery.getContext('2d');
  c.scale(scale, scale);
  seed = 349;
  const skyFill = c.createLinearGradient(0, 0, 0, h);
  for (const [y, col] of [[0,'#061627'], [.36,'#103143'], [.61,'#37606a'], [.73,'#bc8862'], [1,'#081f2e']])
    skyFill.addColorStop(y, col);
  c.fillStyle = skyFill;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 440; i++) {
    c.fillStyle = 'rgba(255,240,206,' + .6 * random() + ')';
    c.fillRect(random() * w, random() * .65 * h, 1.25, 1.25);
  }

  const hill = (x, n) => h * (.64 + .063 * n + .065 * sin(x / w * 6 + n * 2) + .015 * sin(x / w * 17 - n));
  ['#1a3d49', '#123039', '#08262a','#061920'].forEach((shade, n) => {
    c.fillStyle = shade;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 2; x += 2) c.lineTo(x, hill(x, n) + random() * 2);
    c.lineTo(w, h);
    c.fill();
    if (n === 0) return;
    for (let x = 0; x < w; x += 1 + random() * 5) {
      const ground = hill(x, n) + 5;
      const height = (10 + 12 * n * random() ** 2) * (1 + .3 * sin(x / 24));
      c.beginPath();
      c.moveTo(x - .17 * height, ground);
      c.lineTo(x, ground - height);
      c.lineTo(x + .17 * height, ground);
      c.fill();
    }
  });
  for (let i = 0; i < w * 1.35; i++) {
    const x = random() * w;
    const y = h * (.86 + .18 * random());
    const d = random() * .16 * h;
    const tilt = 18 * sin(x / 90) + random() * 15;
    c.strokeStyle = ['#35605688','#0d413b88','#071d22','#051619'][i % 4];
    c.beginPath();
    c.moveTo(x, h);
    c.quadraticCurveTo(x, y - .7 * d, x + tilt, y - d);
    c.stroke();
    if (i % 12 === 0) {
      c.fillStyle = '#56806c88';
      c.beginPath();
      c.ellipse(x + tilt, y - d, 1.3, 6, tilt / 40, 0, tau);
      c.fill();
    }
  }
  const shade = w > 690 ? c.createLinearGradient(0, 0, w * .72, 0) : c.createLinearGradient(0, 0, 0, h * .63);
  shade.addColorStop(0, '#031521fc');
  shade.addColorStop(.48, '#041924e8');
  shade.addColorStop(1, '#04192400');
  c.fillStyle = shade;
  c.fillRect(0, 0, w, h);
  const base = c.createLinearGradient(0, .8 * h, 0, h);
  base.addColorStop(0, '#02131b00');
  base.addColorStop(1, '#020e17ef');
  c.fillStyle = base;
  c.fillRect(0, .8 * h, w, .2 * h);
}

const fire = document.createElement('canvas');
fire.width = fire.height = 96;
const spark = fire.getContext('2d');
const fade = spark.createRadialGradient(48, 48, 0, 48, 48, 48);
for (const [r, colour] of [[0,'#ffffed'],[.066,'#ffffc8'],[.12,'#ffe374c5'],[.27,'#ffc44645'],[.6,'#ffc44610'],[1,'#ffcb4b00']])
  fade.addColorStop(r, colour);
spark.fillStyle = fade;
spark.fillRect(0, 0, 96, 96);

function paint() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(scenery, 0, 0);
  ctx.scale(scale, scale);
  const narrow = w <= 690;
  for (const a of lights) {
    a.px = w * (narrow ? .05 + .90 * a.x : .42 + .55 * a.x) + 8 * cos(a.drift + .62 * time);
    a.py = h * (narrow ? .54 + .32 * a.y : .16 + .65 * a.y) +
      9 * sin(a.drift - .74 * time) - 32 * sin(a.x * tau + 2.6);
    a.flash = (.5 + .5 * cos(a.phase)) ** 5;
  }
  ctx.globalCompositeOperation = 'lighter';
  if (linked) {
    ctx.lineWidth = .75;
    ctx.strokeStyle = '#ffe995';
    for (const {a,b,k} of edges) {
      ctx.globalAlpha = Math.min(.23, k * (.017 + .046 * a.flash));
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }
  }
  for (const a of lights) {
    const radius = (narrow ? 16 : 24) * a.size * (.56 + .64 * a.flash);
    ctx.globalAlpha = .27 + .73 * a.flash;
    ctx.drawImage(fire, a.px - radius, a.py - radius, 2 * radius, 2 * radius);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

let playing = !reduced.matches;
let visible = false;
let last = 0, pending = 0, frame = 0;
function draw(now) {
  if (now - last >= 31) {
    pending += Math.min(.1, (now - last) / 1000);
    last = now;
    while (pending >= dt) { step(); pending -= dt; }
    paint();
  }
  frame = requestAnimationFrame(draw);
}

function sync() {
  cancelAnimationFrame(frame);
  pause.textContent = playing ? 'Pause' : 'Play';
  if (playing && visible && !document.hidden) {
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }
}

join.addEventListener('click', () => {
  linked = !linked;
  join.textContent = linked ? 'Scatter the lights' : 'Connect the lights';
  if (linked) {
    if (!playing) for (let i = 0; i < 180; i++) step();
    note.textContent = playing ? 'Follow one group. Do nearby flashes find a common beat?' : 'Three seconds later. Look for clusters of similar brightness.';
  } else {
    for (const a of lights) a.phase = tau * random();
    for (const edge of edges) edge.k = 1.2;
    note.textContent = 'The lights are scattered again. Which neighbours still blink together by chance?';
  }
  paint();
});
pause.addEventListener('click', () => { playing = !playing; sync(); });
reduced.addEventListener('change', () => { playing = !reduced.matches; sync(); });
document.addEventListener('visibilitychange', sync);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(sky);
new ResizeObserver(() => {
  w = sky.clientWidth;
  h = sky.clientHeight;
  scale = Math.min(2, devicePixelRatio);
  sky.width = scenery.width = Math.round(w * scale);
  sky.height = scenery.height = Math.round(h * scale);
  backdrop();
  paint();
}).observe(sky);
pause.parentElement.hidden = false;
sync();
