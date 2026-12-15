// An illustration of the last conjunct of SpineGauge.gauge_invariance.
// The arcs trace a walk, not a physical field. Only the reference changes.
// SpineGauge.pureGauge uses χ(start) − χ(end) for each directed step.
const byId = (id) => document.getElementById(id);
const angle = byId('compass-angle');
const loop = byId('compass-loop');
const openPath = byId('compass-open');
const panel = byId('compass-scene');
const ctx = panel.getContext('2d');
const motion = document.querySelector('.compass-motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const d = Math.PI / 180;
const sites = [[330, 108], [525, 421], [135, 421]];
const labels = [[523, 234], [330, 515], [137, 234]];
const initial = [30, 20, 40];
let closed = true;
let playing = !reduced.matches;
let visible = false;
let phase = 0;
let previous = 0;
let frame;
let turns;
const format = value => (value < 0 ? '−' + Math.abs(value) : value) + '°';
// Display signed angles in the principal interval, e.g. −10°, not 350°.
const wrap = value => ((value % 360 + 540) % 360) - 180;

function update() {
  const shifts = [Number(angle.value), 0, 0];
  turns = initial.map((turn, i) => turn + shifts[i] - shifts[(i + 1) % 3]);
  const total = wrap(turns[0] + turns[1] + (closed ? turns[2] : 0));
  byId('compass-offset').textContent = format(shifts[0]);
  angle.setAttribute('aria-valuetext', shifts[0] + ' degrees');
  byId('compass-value').textContent = format(total);
  document.querySelectorAll('[data-leg]').forEach(node => {
    const leg = node.dataset.leg;
    const skipped = leg === '2' && !closed;
    node.textContent = skipped ? 'Skipped' : format(leg === 'total' ? total : turns[leg]);
    node.parentElement.classList.toggle('skipped', skipped);
  });
  loop.setAttribute('aria-pressed', String(closed));
  openPath.setAttribute('aria-pressed', String(!closed));
  const path = closed ? 'A → B → C → A' : 'A → B → C';
  panel.setAttribute('aria-label', path + '. Turns of ' + turns.slice(0, closed ? 3 : 2).map(format).join(', ') + '. Total ' + format(total));
  byId('compass-caption').textContent = closed
    ? (shifts[0] ? 'Still 90°. The way back cancels the change on the way out. Now try stopping at C.' :
      'A quarter turn on the whole trip. Drag the gold compass or its slider, then try stopping at C.')
    : 'At C the total is ' + format(total) + '. Turn the compass again. What happens without the last leg?';
  byId('compass-condition').textContent = closed
    ? 'Your route, ' + path + ', meets the condition that the walk closes.'
    : 'Your route, ' + path + ', is open. The guarantee about closed loops no longer applies.';
  draw();
}

const lines = [
  ['hclosed : v m = v 0', 'The last stop, <code>v m</code>, must be the first stop, <code>v 0</code>. The name <code>hclosed</code> lets the proof use that fact later.'],
  ['holonomy (gaugeTwist χ A) v m = holonomy A v m', 'On the left we have changed the local compass readings. On the right we keep the original readings. The total turn is equal. Here <code>A</code> means the collection of link angles, while <code>χ</code> gives the change at each stop.'],
  ['rw [holonomy_gaugeTwist, hclosed, sub_self, add_zero]', 'Rewrite the turn using the rule for changed compasses. Only the first and last corrections remain. They are equal because the path closes. Subtracting a number from itself gives zero. Adding zero leaves the turn unchanged.'],
];

const selectors = document.querySelectorAll('[data-line]');
selectors.forEach(button => button.addEventListener('click', () => {
  for (const other of selectors) other.setAttribute('aria-pressed', String(other === button));
  const [code, words] = lines[button.dataset.line];
  byId('compass-lean').textContent = code;
  byId('compass-reason').innerHTML = words;
}));

function stroke(colour, width = 1) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}
function ring(x, y, r, colour, width, start = 0, end = tau) {
  ctx.beginPath();
  ctx.arc(x, y, r, start, end);
  stroke(colour, width);
}
function thread(x, y, u, v, colour, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  stroke(colour, width);
}
function glow(x, y, radius, rgb, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
  gradient.addColorStop(.25, 'rgba(' + rgb + ',' + alpha * .35 + ')');
  gradient.addColorStop(1, 'rgba(' + rgb + ',0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}
function dust(x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fill();
}
function type(x, y, value, size, colour) {
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '500 ' + size + 'px "Inter Variable", sans-serif';
  ctx.fillText(value, x, y);
}
const amber = '255,182,90';
const ice = '96,207,229';

function compass(i) {
  const [x, y] = sites[i];
  ctx.save();
  ctx.translate(x, y);
  const gold = i === 0;
  const north = (gold ? Number(angle.value) : i === 1 ? 28 : -42) * d;
  const light = gold ? '#ffda97' : '#afe7ed';
  const hue = gold ? amber : ice;
  glow(0, 0, 108, hue, .25);
  for (const r of [59, 68, 78]) ring(0, 0, r, 'rgba(' + hue + ',.5)', .9);
  for (let k = 0; k < 60; k++) {
    const length = k % 5 ? 64 : 60;
    thread(0, -length, 0, -67, light, k % 5 ? .65 : 1.7);
    ctx.rotate(tau / 60);
  }
  ctx.rotate(north);
  for (let k = 0; k < 12; k++) {
    ctx.rotate(tau / 12);
    ctx.beginPath();
    ctx.ellipse(0, -25, 10, 30, 0, 0, tau);
    stroke('rgba(' + hue + ',.44)', 1);
  }
  ctx.beginPath();
  ctx.moveTo(0, -72); ctx.lineTo(9, 0); ctx.lineTo(0, 49); ctx.lineTo(-9, 0); ctx.closePath();
  ctx.fillStyle = 'rgba(' + hue + ',.28)';
  ctx.fill();
  stroke(light, 1.1);
  thread(0, -72, 0, 0, '#fff0ca', 2);
  glow(0, -72, 24, hue, 1);
  dust(0, -72, 4.2, '#fff6cd');
  dust(0, 0, 5, light);
  ctx.restore();
  type(x + [102, 98, -98][i], y + 4, 'ABC'[i], 23, light);
}

// Quadratic bows connect the three dials. Parameter s runs along a single
// arc. The direction of travel is independent of the choice of compass.
function arc(i, q, s) {
  const [x, y] = sites[i];
  const [u, v] = sites[(i + 1) % 3];
  const k = 2 * q * s * (1 - s);
  return [x + (u - x) * s + (v - y) * k, y + (v - y) * s - (u - x) * k];
}
function route(i) {
  if (!closed && i === 2) return;
  const q = .19 + (turns[i] - initial[i]) * .00036;
  for (let k = -8; k <= 8; k++) {
    const bend = q + .013 * k;
    ctx.beginPath();
    for (let j = 0; j <= 32; j++) ctx.lineTo(...arc(i, bend, .215 + .57 * j / 32));
    stroke(k === 0 ? '#ffda92' : '#ecc88848', k === 0 ? 1.45 : .7);
  }
  for (let k = 0; k < 150; k++) {
    const t = (k * .618 + phase / 5) % 1;
    const [x, y] = arc(i, q + .16 * Math.sin(k * 172) * Math.sin(k * 13), .217 + .566 * t);
    dust(x, y, .95 + .6 * Math.sin(k * 12), k % 3 ? '#ffd58888' : '#ffeecc');
  }
  const [x, y] = arc(i, q, .5);
  const [u, v] = arc(i, q, .6);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(v - y, u - x));
  ctx.beginPath();
  ctx.moveTo(-6, -7); ctx.lineTo(3, 0); ctx.lineTo(-6, 7);
  stroke('#fff8da', 2.6);
  ctx.restore();
  type(...labels[i], format(turns[i]), 22, '#ffe5b6');
}

function draw() {
  const scale = panel.width / 660;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 660, 570);
  glow(330, 317, 280, '34,111,143', .33);
  ring(330, 317, 232, '#9dcce835', 1);
  ring(330, 317, 255, '#9dcce828', .8);
  for (let k = 0; k < 650; k++) {
    const x = 330 + 320 * Math.sin(k * 5.31) * Math.sin(k * 31.3);
    const y = 280 + 260 * Math.cos(k * 27.2);
    dust(x, y, .4 + .72 * Math.abs(Math.cos(k * .65)), k % 4 ? '#8dcbd755' : '#ffdd9977');
  }
  for (let i = 0; i < 3; i++) route(i);
  for (let i = 0; i < 3; i++) compass(i);
  const position = phase * (closed ? 3 : 2);
  const i = Math.floor(position);
  const [x, y] = arc(i, .19 + (turns[i] - initial[i]) * .00036, position - i);
  glow(x, y, 39, amber, 1);
  glow(x, y, 13, '255,237,177', 1);
  dust(x, y, 4.2, '#fff');
}

function tick(now) {
  if (now - previous >= 1000 / 30) {
    phase = (phase + Math.min(now - previous, 100) / 7800) % 1;
    previous = now;
    draw();
  }
  frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  motion.classList.toggle('still', !playing);
  motion.setAttribute('aria-label', playing ? 'Pause the travelling light' : 'Play the travelling light');
  if (visible && playing && !document.hidden) {
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
function choosePath(isLoop) {
  closed = isLoop;
  phase = 0;
  update();
}
// The slider remains the keyboard and screen-reader control. The dial
// provides a second way to set exactly the same bounded angle.
const dial = document.querySelector('.compass-drag');
function drag(event) {
  const box = dial.getBoundingClientRect();
  const dx = event.clientX - box.left - box.width / 2;
  const dy = box.top + box.height / 2 - event.clientY;
  if (Math.hypot(dx, dy) < 6) return;
  const degrees = Math.round(Math.atan2(dx, dy) / d);
  if (Math.abs(degrees) > 120 && Math.sign(degrees) !== Math.sign(Number(angle.value))) return;
  angle.value = degrees;
  update();
}
dial.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  dial.setPointerCapture(event.pointerId);
  drag(event);
});
dial.addEventListener('pointermove', event => {
  if (dial.hasPointerCapture(event.pointerId)) drag(event);
});
angle.addEventListener('input', update);
loop.addEventListener('click', () => choosePath(true));
openPath.addEventListener('click', () => choosePath(false));
motion.addEventListener('click', () => { playing = !playing; sync(); });
reduced.addEventListener('change', () => { playing = !reduced.matches; sync(); });
document.addEventListener('visibilitychange', sync);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(panel);
new ResizeObserver(() => {
  const ratio = Math.min(devicePixelRatio, 2);
  panel.width = Math.round(panel.clientWidth * ratio);
  panel.height = Math.round(panel.width * 570 / 660);
  draw();
}).observe(panel);
motion.hidden = false;
update();
sync();
