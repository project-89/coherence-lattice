import { createLattice, rows, columns, count, dt, separation } from './sky-physics.js';

const canvas = document.querySelector('#ripple-field');
const ctx = canvas.getContext('2d');
const play = document.querySelector('#ripple-play');
const kick = document.querySelector('#ripple-kick');
const timeline = document.querySelector('.ripple-timeline');
const scrub = document.querySelector('#ripple-scrub');
const clock = document.querySelector('#ripple-time');
const note = document.querySelector('#ripple-observation');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const x = new Float32Array(count);
const y = new Float32Array(count);
const end = 6 / dt;
scrub.max = end;
let live = createLattice();
let control;
let step = 0;
let saved = [];
let playing = !reduced.matches;
let inView = false;
let request;
let previous;
let fraction = 0;

// A pair of numerical checkpoints every tenth of a simulated second keeps
// memory bounded. Use the same solver to fill the gaps when seeking.
function checkpoint() {
  if (step % 6 === 0 && !saved[step]) {
    saved[step] = [live, control].map(({ phase, bond }) => ({
      phase: phase.slice(), bond: bond.slice(),
    }));
  }
}

function advance() {
  live.step();
  if (!control) return;
  control.step();
  step++;
  checkpoint();
}

function seek(to) {
  if (!control) return;
  let start = to - to % 6;
  while (!saved[start]) start -= 6;
  [live, control] = saved[start].map(state => createLattice(state));
  step = start;
  while (step < to) advance();
}

function draw() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const scale = canvas.width / w;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  const dx = w / (rows + 14);
  const dy = h / columns;
  const size = Math.max(.65, Math.min(1.5, dx / 7));
  let changed = 0;
  // Orthographic view. Draw the far edge first. The phase height and the
  // difference highlight are separate cues with a common, fixed scale.
  for (let j = 0; j < columns; j++) {
    const z = j / (columns - 1) - .5;
    for (let i = 0; i < rows; i++) {
      const a = i * columns + j;
      const th = live.phase[a];
      const d = control ? separation(th, control.phase[a]) : 0;
      if (d > .01) changed++;
      const glow = Math.min(1, Math.sqrt(d * 2.8));
      x[a] = w * .5 + dx * ((i - (rows - 1) / 2) * (1 + .14 * z) + z * 6);
      y[a] = h * .54 + z * dy * 20 + h * (.122 * Math.sin(th) - glow * .17);
      if (i) {
        ctx.beginPath();
        ctx.moveTo(x[a - columns], y[a - columns]);
        ctx.lineTo(x[a], y[a]);
        if (j > 0 && i % 2 === 0) ctx.lineTo(x[a - 1], y[a - 1]);
        ctx.lineWidth = .6;
        ctx.strokeStyle = d > .01 ? 'rgba(80,193,242,.56)' : 'rgba(232,168,92,.29)';
        ctx.stroke();
      }
      const light = .5 + .5 * Math.cos(th);
      const radius = (.63 + light * .68 + glow * .8 + z * .4) * size;
      ctx.fillStyle = d > .01 ? '#88deff' : '#ffca7b';
      ctx.globalAlpha = .44 + .52 * light;
      ctx.beginPath();
      ctx.arc(x[a], y[a], radius, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = .055 + glow * .1;
      ctx.beginPath();
      ctx.arc(x[a], y[a], radius * 3.25, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  if (control) {
    clock.textContent = (step * dt).toFixed(1) + ' s';
    scrub.value = step;
    scrub.setAttribute('aria-valuetext', clock.textContent + ' of 6 s');
    const message = changed + ' clocks differ from the untouched copy.';
    if (note.textContent !== message) note.textContent = message;
  }
}

function tick(now) {
  fraction += Math.min(now - previous, 100) / 1000;
  previous = now;
  if (fraction >= 2 * dt) {
    while (fraction >= dt && step < end) {
      advance();
      fraction -= dt;
    }
    draw();
  }
  if (step === end) setPlaying(false);
  else request = requestAnimationFrame(tick);
}

function setPlaying(on) {
  playing = on;
  play.textContent = on ? 'Pause' : step === end ? 'Replay' : 'Play';
  cancelAnimationFrame(request);
  if (on && inView && !document.hidden) {
    previous = performance.now();
    fraction = 0;
    request = requestAnimationFrame(tick);
  }
}

function pulse(site) {
  control = createLattice(live);
  live.pulse(site);
  saved = [];
  step = 0;
  checkpoint();
  timeline.hidden = false;
  kick.textContent = 'New pulse';
  setPlaying(!reduced.matches);
  draw();
}

kick.addEventListener('click', () => pulse(Math.floor(rows / 2) * columns + Math.floor(columns / 2)));
canvas.addEventListener('click', e => {
  const box = canvas.getBoundingClientRect();
  let nearest = 0, distance = Infinity;
  for (let i = 0; i < count; i++) {
    const d = (x[i] + box.left - e.clientX) ** 2 + (y[i] + box.top - e.clientY) ** 2;
    if (d < distance) { distance = d; nearest = i; }
  }
  pulse(nearest);
});
play.addEventListener('click', () => {
  if (step === end) seek(0);
  setPlaying(!playing);
  draw();
});
scrub.addEventListener('input', () => {
  seek(Number(scrub.value));
  setPlaying(false);
  draw();
});
document.addEventListener('visibilitychange', () => setPlaying(playing));
reduced.addEventListener('change', () => setPlaying(!reduced.matches && step < end));
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  setPlaying(playing);
}).observe(canvas);
new ResizeObserver(() => {
  const scale = Math.min(2, window.devicePixelRatio);
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  draw();
}).observe(canvas);
