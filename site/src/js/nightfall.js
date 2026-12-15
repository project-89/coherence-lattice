import { columns, rows, count, createLattice, dt, separation } from './sky-physics.js';

const canvas = document.querySelector('.orbits');
const toggle = document.querySelector('#sky-toggle');
const sendPulse = document.querySelector('#sky-pulse');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const { sin, cos } = Math;
const sky = createLattice();
let twin;
let steps = 0;
let age = 0;
const x = new Float32Array(count);
const y = new Float32Array(count);
const response = new Float32Array(count);

// Bloom sprites keep the renderer local and inexpensive on high-density screens.
function light(colour) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const c = sprite.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [r, alpha] of [[0, 1], [.14, .92], [.24, .38], [.55, .11], [1, 0]]) {
    g.addColorStop(r, 'rgba(' + colour + ',' + alpha + ')');
  }
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return sprite;
}

const amber = light('255,187,91');
const ice = light('117,217,255');

function flare(sprite, px, py, r) {
  ctx.drawImage(sprite, px - r, py - r, 2 * r, 2 * r);
}

// A decorative projection of the periodic grid. Each site is a light on one
// thread. Phase moves the light, K shapes the thread and the pulse colours
// only sites whose phase actually diverged from their no-input sibling.
function draw() {
  const t = steps * dt;
  ctx.setTransform(canvas.width / 600, 0, 0, canvas.height / 600, canvas.width / 2, canvas.height / 2);
  ctx.clearRect(-300, -300, 600, 600);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = .07;
  flare(amber, 0, 0, 280);
  ctx.globalAlpha = 1;
  ctx.lineWidth = .74;
  const flares = [];
  for (let row = 0; row < rows; row++) {
    const start = row * columns;
    const a = row * tau / rows;
    const tilt = 3 * a + .105 * t;
    const angle = a + .019 * t;
    const ca = cos(angle), sa = sin(angle);
    const offset = 34 * cos(tilt);
    const rx = 175 + 12 * sin(tilt);
    const ry = 88 + 61 * cos(tilt + .75);
    let strength = 0;
    for (let j = 0; j < columns; j++) {
      const i = start + j;
      const phase = sky.phase[i];
      const k = sky.bond[2 * i];
      const delta = twin ? separation(phase, twin.phase[i]) : 0;
      const heat = response[i] = Math.min(1, delta * 4.5) * Math.min(1, 6 - age * dt);
      strength = Math.max(strength, heat);
      const p = j * tau / columns + 2 * a + .13 * phase + .065 * sin(phase);
      const radius = 1 + .038 * (k - 1.6) + .027 * sin(phase) + .17 * heat;
      const u = offset + rx * cos(p) * radius;
      const v = ry * sin(p) * radius;
      x[i] = u * ca - v * sa;
      y[i] = u * sa + v * ca;
    }
    // Smooth the polyline through the midpoints of adjacent samples.
    const last = start + columns - 1;
    ctx.beginPath();
    ctx.moveTo((x[start] + x[last]) / 2, (y[start] + y[last]) / 2);
    for (let i = start; i <= last; i++) {
      const j = i === last ? start : i + 1;
      ctx.quadraticCurveTo(x[i], y[i], (x[i] + x[j]) / 2, (y[i] + y[j]) / 2);
    }
    ctx.strokeStyle = 'rgba(255,200,120,' + (.26 + .105 * cos(5 * a + .12 * t) + .14 * strength) + ')';
    ctx.stroke();

    // One travelling highlight per filament, plus the much finer field of
    // individual oscillator lights. Stagger the optical phase of each thread.
    const bias = row * 2.4;
    const crest = ((bias - sky.phase[start]) / tau % 1 + 1) % 1 * columns;
    const j = Math.floor(crest);
    const mix = crest - j;
    const m = start + j, n = start + (j + 1) % columns;
    flares.push([x[m] * (1 - mix) + x[n] * mix, y[m] * (1 - mix) + y[n] * mix, 1.35 + .74 * cos(bias + sky.phase[m])]);
  }

  ctx.fillStyle = '#ffdda4';
  for (let i = 0; i < count; i++) {
    const magnitude = .5 + .5 * cos(sky.phase[i] + i * .71);
    ctx.globalAlpha = .2 + .48 * magnitude;
    const size = .48 + .93 * magnitude;
    ctx.fillRect(x[i] - size / 2, y[i] - size / 2, size, size);
    if (response[i] > .001) {
      ctx.globalAlpha = response[i];
      flare(ice, x[i], y[i], 5 + 10 * response[i]);
    }
  }
  ctx.globalAlpha = 1;

  // Long outer arcs and stardust are visual guides, outside the simulation.
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4 - .018 * t;
    const r = 206 + 24 * sin(i * 4);
    const s = 148 + 59 * cos(i * 3);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, s, a, 0, tau);
    ctx.strokeStyle = 'rgba(255,211,148,.29)';
    ctx.stroke();
    const p = 3 * i + .045 * t;
    flares.push([r * cos(p) * cos(a) - s * sin(p) * sin(a),
                 r * cos(p) * sin(a) + s * sin(p) * cos(a), 2.15 + sin(i + t * .55)]);
  }
  for (let i = 0; i < 480; i++) {
    const a = i * 2.4 + .008 * t;
    const r = 175 + 90 * sin(i * 41) * cos(i * 8);
    ctx.globalAlpha = .42 + .38 * sin(i + .5 * t);
    ctx.beginPath();
    ctx.arc(r * cos(a), r * sin(a), .78 + .43 * sin(i * 3), 0, tau);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const [px, py, r] of flares) {
    flare(amber, px, py, 5.4 * r);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, tau);
    ctx.fill();
  }
}

if (ctx) {
  let visible = false;
  let playing = !reduced.matches;
  let frame = 0;
  let last = 0;
  let remainder = 0;
  const events = [];
  const result = document.querySelector('#sky-note');
  const observation = document.querySelector('#pulse-observation');

  // Side-by-side control is exact at the moment of branching, including K.
  // The five directly displaced sites are included in the displayed count.
  function measure() {
    let changed = 0;
    for (let i = 0; i < count; i++) {
      if (separation(sky.phase[i], twin.phase[i]) > .01) changed++;
    }
    result.textContent = changed + ' lights changed';
    observation.dataset.age = age;
    observation.textContent = 'After ' + (age * dt).toFixed(1) + ' simulated seconds, ' +
      changed + ' of ' + count.toLocaleString('en-US') + ' lights differed from the unpulsed copy.';
  }

  function tick(now) {
    // Use fixed physics steps, independent of screen refresh. Drop elapsed
    // time on a suspended tab rather than integrating a large unstable step.
    if (now - last >= 1000 / 30 - 1) {
      remainder += Math.min(now - last, 100) / 1000;
      last = now;
      while (remainder >= dt) {
        sky.step();
        steps++;
        if (twin) {
          twin.step();
          age++;
          if (age % 30 === 0) measure();
          if (age === 6 / dt) twin = null;
        }
        remainder -= dt;
      }
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (twin) measure();
    toggle.setAttribute('aria-label', playing ? 'Pause motion' : 'Play motion');
    toggle.classList.toggle('paused', !playing);
    if (playing && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function pulse(site) {
    twin = createLattice(sky);
    sky.pulse(site);
    age = 0;
    events.push([steps, site]);
    observation.dataset.events = JSON.stringify(events);
    document.querySelector('#pulse-brief').hidden = false;
    result.hidden = false;
    measure();
    draw();
  }

  sendPulse.hidden = toggle.hidden = false;
  sendPulse.addEventListener('click', () => pulse((events.length * 641 + 490) % count));
  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * 600 / rect.width - 300;
    const py = (event.clientY - rect.top) * 600 / rect.height - 300;
    let nearest = 0, distance = Infinity;
    for (let i = 0; i < count; i++) {
      const d = (x[i] - px) ** 2 + (y[i] - py) ** 2;
      if (d < distance) { nearest = i; distance = d; }
    }
    pulse(nearest);
  });
  toggle.addEventListener('click', () => { playing = !playing; sync(); });
  reduced.addEventListener('change', () => { playing = !reduced.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  new ResizeObserver(() => {
    canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio));
    draw();
  }).observe(canvas);
  sync();
}

// Preserve direct links to the earlier research sections.
function revealNotes() {
  const section = document.getElementById(location.hash.slice(1));
  const notes = section?.closest('.field-notes');
  if (notes) {
    notes.open = true;
    section.scrollIntoView();
  }
}
window.addEventListener('hashchange', revealNotes);
revealNotes();
