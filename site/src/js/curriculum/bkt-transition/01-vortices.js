import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';
import '../glossary-terms.js';

function wrap(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

function drawField(ctx, theta, N, x0, y0, w, cores) {
  const cell = w / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const t = theta(x + 0.5, y + 0.5);
    const hue = ((t + Math.PI) / (2 * Math.PI)) * 360;
    ctx.fillStyle = `hsla(${hue.toFixed(0)}, 32%, 38%, 0.35)`;
    ctx.fillRect(x0 + x * cell, y0 + y * cell, cell + 0.5, cell + 0.5);
  }
  ctx.strokeStyle = palette.text; ctx.lineWidth = 1.4;
  const step = Math.max(2, Math.round(N / 14));
  for (let y = step; y < N; y += step) for (let x = step; x < N; x += step) {
    const t = theta(x, y);
    const cx = x0 + x * cell, cy = y0 + y * cell, L = cell * step * 0.32;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(t) * L, cy - Math.sin(t) * L);
    ctx.lineTo(cx + Math.cos(t) * L, cy + Math.sin(t) * L);
    ctx.stroke();
    ctx.fillStyle = palette.text;
    ctx.beginPath(); ctx.arc(cx + Math.cos(t) * L, cy + Math.sin(t) * L, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  if (cores) cores.forEach(c => {
    ctx.fillStyle = c.q > 0 ? palette.orange : palette.purple;
    ctx.beginPath(); ctx.arc(x0 + c.x * cell, y0 + c.y * cell, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.bg; ctx.lineWidth = 2; ctx.stroke();
  });
  ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w, w);
}

function borderWinding(theta, N) {
  const pts = [];
  const m = 1.5;
  for (let x = m; x <= N - m; x += 0.125) pts.push([x, m]);
  for (let y = m; y <= N - m; y += 0.125) pts.push([N - m, y]);
  for (let x = N - m; x >= m; x -= 0.125) pts.push([x, N - m]);
  for (let y = N - m; y >= m; y -= 0.125) pts.push([m, y]);
  let tot = 0, prev = theta(pts[0][0], pts[0][1]);
  for (let i = 1; i <= pts.length; i++) {
    const t = theta(pts[i % pts.length][0], pts[i % pts.length][1]);
    tot += wrap(t - prev); prev = t;
  }
  return Math.round(tot / (2 * Math.PI));
}

// ============================================================
// FIG 1: place vortices
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-place');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 430);
  const readout = document.getElementById('place-readout');
  const signBtn = document.getElementById('place-sign');
  const N = 46, x0 = 150, y0 = 25, w = 380;
  let sign = 1;
  const cores = [{ x: N * 0.5, y: N * 0.5, q: 1 }];

  signBtn.addEventListener('click', () => {
    sign = -sign;
    signBtn.textContent = sign > 0 ? 'placing: +1 vortex' : 'placing: −1 vortex';
    draw();
  });
  document.getElementById('place-clear').addEventListener('click', () => { cores.length = 0; draw(); });

  const theta = (x, y) => {
    let t = 0.4;
    for (const c of cores) t += c.q * Math.atan2(y - c.y, x - c.x);
    return t;
  };

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * (680 / r.width), py = (e.clientY - r.top) * (430 / r.height);
    const gx = (px - x0) / (w / N), gy = (py - y0) / (w / N);
    if (gx > 2 && gx < N - 2 && gy > 2 && gy < N - 2 && cores.length < 6) cores.push({ x: gx, y: gy, q: sign });
    draw();
  });

  const add = document.getElementById('place-add');
  add.addEventListener('click', () => {
    if (cores.length >= 6) return;
    const angle = Math.PI * cores.length / 3;
    cores.push({x: N / 2 + 10 * Math.cos(angle), y: N / 2 + 10 * Math.sin(angle), q: sign});
    draw();
  });

  function draw() {
    add.disabled = cores.length >= 6;
    ctx.clearRect(0, 0, 680, 430);
    drawField(ctx, theta, N, x0, y0, w, cores);
    const wind = borderWinding(theta, N);
    const list = cores.length ? cores.map(c => (c.q > 0 ? '+1' : '−1')).join(', ') : 'none';
    readout.textContent = `border winding = ${wind} · charges placed: ${list}`;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('click inside the box to place (max 6)', x0 + w / 2, y0 + w + 22);
  }
  draw();
  document.addEventListener('themechange', draw);
})();

// ============================================================
// FIG 2: relax ripple vs vortex
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-comb');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const readout = document.getElementById('comb-readout');
  const N = 36, w = 290, xL = 30, xR = 360, y0 = 25;
  let ripple, vortex, relaxing = false;

  function seed() {
    ripple = new Float64Array(N * N);
    vortex = new Float64Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      ripple[y * N + x] = 0.9 * Math.sin(x * 0.45) * Math.cos(y * 0.3) + 0.5 * Math.sin((x + y) * 0.22);
      vortex[y * N + x] = Math.atan2(y - N / 2 + 0.5, x - N / 2 + 0.5);
    }
    relaxing = false;
  }
  seed();
  const run = document.getElementById('comb-relax');
  run.addEventListener('click', () => {
    relaxing = !relaxing;
    run.textContent = relaxing ? 'Pause' : 'Relax both fields';
  });
  document.getElementById('comb-reset').addEventListener('click', () => {
    seed();
    run.textContent = 'Relax both fields';
  });

  function relaxStep(th) {
    const nt = new Float64Array(th);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      const pull = wrap(th[i + 1] - th[i]) + wrap(th[i - 1] - th[i]) + wrap(th[i + N] - th[i]) + wrap(th[i - N] - th[i]);
      nt[i] = th[i] + 0.18 * pull;
    }
    for (let x = 0; x < N; x++) { nt[x] = nt[N + x]; nt[(N - 1) * N + x] = nt[(N - 2) * N + x]; }
    for (let y = 0; y < N; y++) { nt[y * N] = nt[y * N + 1]; nt[y * N + N - 1] = nt[y * N + N - 2]; }
    th.set(nt);
  }
  function gradE(th) {
    let E = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (x+1 < N) E += 1 - Math.cos(wrap(th[i + 1] - th[i]));
      if (y+1 < N) E += 1 - Math.cos(wrap(th[i + N] - th[i]));
    }
    return E;
  }
  function windCenter(th) {
    const m = Math.round(N * 0.25), M = N - m;
    const pts = [];
    for (let x = m; x <= M; x++) pts.push([x, m]);
    for (let y = m; y <= M; y++) pts.push([M, y]);
    for (let x = M; x >= m; x--) pts.push([x, M]);
    for (let y = M; y >= m; y--) pts.push([m, y]);
    let tot = 0, prev = th[pts[0][1] * N + pts[0][0]];
    for (let i = 1; i <= pts.length; i++) {
      const p = pts[i % pts.length];
      const t = th[p[1] * N + p[0]];
      tot += wrap(t - prev); prev = t;
    }
    return Math.round(tot / (2 * Math.PI));
  }

  function draw() {
    if (relaxing) { for (let s = 0; s < 10; s++) { relaxStep(ripple); relaxStep(vortex); } }
    ctx.clearRect(0, 0, 680, 400);
    const fr = (x, y) => ripple[Math.min(N - 1, Math.max(0, Math.round(y))) * N + Math.min(N - 1, Math.max(0, Math.round(x)))];
    const fv = (x, y) => vortex[Math.min(N - 1, Math.max(0, Math.round(y))) * N + Math.min(N - 1, Math.max(0, Math.round(x)))];
    drawField(ctx, fr, N, xL, y0, w, null);
    drawField(ctx, fv, N, xR, y0, w, [{ x: N / 2, y: N / 2, q: 1 }]);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('smooth ripple', xL + w / 2, y0 + w + 20);
    ctx.fillText('one vortex', xR + w / 2, y0 + w + 20);
    const eR = gradE(ripple), eV = gradE(vortex), wV = windCenter(vortex);
    readout.textContent = `ripple energy ${eR.toFixed(1)} · vortex energy ${eV.toFixed(1)} · loop winding ${wV}`;
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG 3: pair annihilation
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-pair');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 430);
  const readout = document.getElementById('pair-readout');
  const N = 46, x0 = 150, y0 = 25, w = 380;
  let plus, minus, alive, dragging = null;

  function seed() {
    plus = { x: N * 0.38, y: N * 0.5, q: 1 };
    minus = { x: N * 0.62, y: N * 0.5, q: -1 };
    alive = true; dragging = null;
  }
  seed();
  document.getElementById('pair-step')?.addEventListener('click', () => {
    if (!alive) return;
    else {
      const dx = minus.x - plus.x, dy = minus.y - plus.y;
      const f = Math.min(0.5, 2.2 / Math.hypot(dx, dy));
      plus.x += f * dx; plus.y += f * dy;
      minus.x -= f * dx; minus.y -= f * dy;
      if (Math.hypot(plus.x - minus.x, plus.y - minus.y) < 2.4) alive = false;
    }
    draw();
  });
  document.getElementById('pair-reset').addEventListener('click', () => { seed(); draw(); });

  const theta = (x, y) => {
    if (!alive) return 0.4;
    return 0.4 + Math.atan2(y - plus.y, x - plus.x) - Math.atan2(y - minus.y, x - minus.x);
  };

  function toGrid(e) {
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * (680 / r.width), py = (e.clientY - r.top) * (430 / r.height);
    return [(px - x0) / (w / N), (py - y0) / (w / N)];
  }
  function down(e) {
    if (!alive) return;
    const [gx, gy] = toGrid(e.touches ? e.touches[0] : e);
    for (const c of [plus, minus]) {
      if (Math.hypot(gx - c.x, gy - c.y) < 3.5) { dragging = c; e.preventDefault(); }
    }
  }
  function move(e) {
    if (!dragging) return;
    const [gx, gy] = toGrid(e.touches ? e.touches[0] : e);
    dragging.x = Math.min(N - 3, Math.max(3, gx));
    dragging.y = Math.min(N - 3, Math.max(3, gy));
    e.preventDefault();
  }
  function up() {
    dragging = null;
    if (alive && Math.hypot(plus.x - minus.x, plus.y - minus.y) < 2.4) alive = false;
  }
  canvas.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', down, { passive: false });
  window.addEventListener('touchmove', move, { passive: false });
  window.addEventListener('touchend', up);

  function borderDisturbance() {
    let s = 0, n = 0;
    const m = 2;
    const ring = [];
    for (let x = m; x <= N - m; x++) { ring.push([x, m]); ring.push([x, N - m]); }
    for (let y = m; y <= N - m; y++) { ring.push([m, y]); ring.push([N - m, y]); }
    for (const [x, y] of ring) {
      s += Math.abs(wrap(theta(x + 0.7, y) - theta(x, y)));
      n++;
    }
    return s / n;
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 430);
    drawField(ctx, theta, N, x0, y0, w, alive ? [plus, minus] : null);
    document.getElementById('pair-step').disabled = !alive;
    if (!alive) {
      ctx.fillStyle = palette.textSoft; ctx.font = 'italic 15px serif'; ctx.textAlign = 'center';
      ctx.fillText('Pair removed · winding zero', x0 + w / 2, y0 + w / 2);
      readout.textContent = 'annihilated · far-field disturbance 0.000';
    } else {
      const sep = Math.hypot(plus.x - minus.x, plus.y - minus.y);
      const d = borderDisturbance();
      readout.textContent = `separation ${sep.toFixed(1)} cells · far-field disturbance ${d.toFixed(3)}`;
    }
  }
  runWhenVisible(canvas, draw);
})();
