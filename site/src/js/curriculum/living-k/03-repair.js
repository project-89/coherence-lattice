import { setupHiDPICanvas, runWhenVisible, palette, R0, makeSoundToggle, makeVoices } from '../../common.js';

const r = 5.9;

// Separate repeatable streams so viewing time and probe clicks cannot change a trial.
function generator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// ============================================================
// FIG A: healing memory
// ============================================================
(() => {
  const W = 680, H = 470;
  const canvas = document.getElementById('canvas-repair');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('rp-readout');

  const L = 10, N = 100, dt = 0.05, eta = 0.5;
  const patt = [];
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) patt.push(x < 5 ? 0 : Math.PI);
  const bonds = [];
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x;
    if (x + 1 < L) bonds.push([i, y * L + x + 1]);
    if (y + 1 < L) bonds.push([i, ((y + 1) % L) * L + x]);
  }
  let Ks, th, om, damagedSet, mode, healLeft, lastRecall;

  let jitter, reminder;
  const probe = document.getElementById('rp-probe');
  const heal = document.getElementById('rp-heal');
  const randomStart = document.getElementById('rp-unassisted');
  function lockControls(locked) {
    probe.disabled = heal.disabled = randomStart.disabled = locked;
  }
  function carve() {
    lockControls(false);
    reminder = null;
    const rnd = generator(781);
    jitter = generator(136);
    Ks = bonds.map(([i, j]) => Math.cos(patt[i] - patt[j]) > 0 ? 1.6 : 0.35);
    om = Array.from({ length: N }, () => (rnd() - 0.5) * 0.15);
    th = patt.map(p => p + (rnd() - 0.5) * 0.3);
    damagedSet = []; mode = 'idle'; healLeft = 0; lastRecall = null;
  }
  carve();

  const sound = makeSoundToggle(document.getElementById('repair-controls'), { label: 'hear the memory' });
  const SAMP = [11, 14, 33, 38, 55, 58, 77, 82];
  const voices = makeVoices(sound, SAMP.length, { freq: 220 });
  const vel = new Float64Array(SAMP.length);

  function stepNet(learn, noise) {
    const acc = new Float64Array(N);
    for (let b = 0; b < bonds.length; b++) {
      const i = bonds[b][0], j = bonds[b][1];
      const s = Math.sin(th[j] - th[i]);
      acc[i] += Ks[b] * s; acc[j] -= Ks[b] * s;
      if (learn) {
        const c = Math.cos(th[j] - th[i]);
        Ks[b] = Math.max(0, Ks[b] + eta * (R0(Math.max(0, Ks[b])) * c - 2 * Ks[b] / r) * dt);
      }
    }
    SAMP.forEach((idx, k) => { vel[k] = 0.9 * vel[k] + 0.1 * (om[idx] + acc[idx]); });
    for (let i = 0; i < N; i++) th[i] += (om[i] + acc[i]) * dt + (noise ? (jitter() - 0.5) * noise : 0);
  }

  // 170 edges lie inside a stripe, only 10 cross the boundary.
  // Weight the two edge classes equally so uniform synchrony scores 50%.
  function scoreState(state) {
    const right = [0, 0], total = [0, 0];
    for (const [i, j] of bonds) {
      const group = Number(patt[i] !== patt[j]);
      total[group]++;
      if (Math.cos(state[i] - state[j]) * (group ? -1 : 1) > 0) right[group]++;
    }
    return right.map((value, i) => value / total[i]);
  }
  function probeOnce(rnd) {
    const t2 = patt.map(p => rnd() < 0.45 ? p : rnd() * Math.PI * 2);
    for (let t = 0; t < 800; t++) {
      const acc = new Float64Array(N);
      for (let b = 0; b < bonds.length; b++) {
        const i = bonds[b][0], j = bonds[b][1];
        const s = Math.sin(t2[j] - t2[i]);
        acc[i] += Ks[b] * s; acc[j] -= Ks[b] * s;
      }
      for (let i = 0; i < N; i++) t2[i] += (om[i] + acc[i]) * dt;
    }
    return scoreState(t2);
  }

  probe.addEventListener('click', () => {
    const rnd = generator(494);
    let within = 0, across = 0;
    for (let k = 0; k < 5; k++) {
      const pair = probeOnce(rnd);
      within += pair[0] / 5;
      across += pair[1] / 5;
    }
    lastRecall = `Balanced ${Math.round(50 * (within + across))}% · within ${Math.round(100 * within)}% · across ${Math.round(100 * across)}%`;
  });

  function damage(toK) {
    carve();
    const draw = generator(584);
    bonds.forEach((bd, k) => {
      if (Ks[k] > 0.8 && draw() < 0.55) { Ks[k] = toK; damagedSet.push(k); }
    });
  }
  document.getElementById('rp-fray').addEventListener('click', () => damage(0.03));
  document.getElementById('rp-vaporize').addEventListener('click', () => damage(0));
  function adapt(withReminder) {
    reminder = withReminder;
    const rnd = generator(109);
    th = patt.map(p => withReminder ? p + (rnd() - 0.5) * 0.3 : rnd() * Math.PI * 2);
    jitter = generator(136);
    lastRecall = null;
    lockControls(true);
    mode = 'healing'; healLeft = 10000;
  }
  heal.addEventListener('click', () => adapt(true));
  randomStart.addEventListener('click', () => adapt(false));
  document.getElementById('rp-reset').addEventListener('click', carve);

  function draw() {
    if (mode === 'healing') {
      const chunk = Math.min(220, healLeft);
      for (let s = 0; s < chunk; s++) stepNet(true, 0.02);
      healLeft -= chunk;
      if (healLeft <= 0) { mode = 'idle'; lockControls(false); }
    } else {
      for (let s = 0; s < 3; s++) stepNet(false, 0.01);
    }

    ctx.clearRect(0, 0, W, H);
    const cell = 36, gw = L * cell;
    const x0 = (W - gw) / 2 + 18, y0 = 30, cc = cell * 0.5;

    for (let b = 0; b < bonds.length; b++) {
      const [i, j] = bonds[b];
      const xi = x0 + (i % L) * cell + cc - cell / 2, yi = y0 + Math.floor(i / L) * cell + cc - cell / 2;
      const xj = x0 + (j % L) * cell + cc - cell / 2, yj = y0 + Math.floor(j / L) * cell + cc - cell / 2;
      const damaged = damagedSet.includes(b) && Ks[b] < 0.5;
      ctx.save();
      ctx.strokeStyle = damaged ? palette.burgundy : palette.orange;
      ctx.globalAlpha = damaged ? 0.85 : Math.min(1, Ks[b] / 2.2) * 0.9 + 0.06;
      ctx.lineWidth = damaged ? 1.2 : 0.5 + Math.min(1, Ks[b] / 2.2) * 3.2;
      ctx.beginPath(); ctx.moveTo(xi, yi); ctx.lineTo(xj, yj); ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < N; i++) {
      const x = x0 + (i % L) * cell - cell / 2 + cc, y = y0 + Math.floor(i / L) * cell - cell / 2 + cc;
      const br = (Math.cos(th[i]) + 1) / 2;
      ctx.fillStyle = `rgb(${40 + br * 215}, ${40 + br * 170}, ${50 + br * 80})`;
      ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    const regrown = damagedSet.filter(k => Ks[k] > 0.8).length;
    ctx.fillText(
      mode === 'healing' ? `Updating links ${Math.round(100 - healLeft / 100)}% …`
        : damagedSet.length ? `damaged bonds: ${damagedSet.length} · regrown so far: ${regrown}`
        : 'Bright links connect the two groups internally',
      W / 2, y0 + gw + 12);

    voices && SAMP.forEach((idx, k) => voices.set(k, 220 * (1 + vel[k] * 0.55), 1));

    const run = reminder === null ? '' : reminder ? 'Reminder · ' : 'Random start · ';
    const stage = mode === 'healing' ? 'Updating links…' : lastRecall ?? 'Probe to measure';
    const result = run + stage + (damagedSet.length ? ` · regrown ${regrown}/${damagedSet.length}` : '');
    if (readout.textContent !== result) readout.textContent = result;
  }

  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: bridge + Fiedler structural channel
// ============================================================
(() => {
  const W = 680, H = 400;
  const canvas = document.getElementById('canvas-bridge');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('br-readout');
  const toggleBtn = document.getElementById('br-toggle');

  const n = 8, dt = 0.05, eta = 0.5, etaS = 1.4;
  const edges = [];
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) edges.push([a, b]);
  for (let a = 4; a < 8; a++) for (let b = a + 1; b < 8; b++) edges.push([a, b]);
  edges.push([3, 4]);
  const BR = edges.length - 1;

  let Ks, th, om, useF = false, S = null, l2 = 0, l20 = 0, l2hist = [], tick = 0;
  function reset() {
    const rnd = generator(195);
    Ks = edges.map(() => 1.2);
    om = Array.from({ length: n }, (_, i) => (i < 4 ? -0.45 : 0.45) + (rnd() - 0.5) * 0.1);
    th = Array.from({ length: n }, () => rnd() * Math.PI * 2);
    S = null; l2hist = []; tick = 0; l20 = 0;
  }
  reset();
  document.getElementById('br-reset').addEventListener('click', reset);
  document.getElementById('br-cut').addEventListener('click', () => {
    Ks[BR] = 0;
    tick = 0;
    l2hist.push(0);
  });
  toggleBtn.addEventListener('click', () => {
    useF = !useF;
    toggleBtn.setAttribute('aria-pressed', String(useF));
    tick = 0;
    toggleBtn.textContent = 'Structural channel ' + (useF ? 'ON' : 'OFF');
    toggleBtn.classList.toggle('primary', !useF);
  });

  function computeL2() {
    const Lm = Array.from({ length: n }, () => new Float64Array(n));
    edges.forEach(([i, j], b) => {
      Lm[i][j] -= Ks[b]; Lm[j][i] -= Ks[b]; Lm[i][i] += Ks[b]; Lm[j][j] += Ks[b];
    });
    let c = 1;
    for (let i = 0; i < n; i++) c = Math.max(c, Lm[i][i] * 2 + 1);
    const rnd = generator(112);
    let v = Array.from({ length: n }, () => rnd() - 0.5);
    for (let it = 0; it < 1200; it++) {
      const m = v.reduce((a, b) => a + b, 0) / n;
      for (let i = 0; i < n; i++) v[i] -= m;
      const w = new Float64Array(n);
      for (let i = 0; i < n; i++) { w[i] = c * v[i]; for (let j = 0; j < n; j++) w[i] -= Lm[i][j] * v[j]; }
      let nn = 0; for (let i = 0; i < n; i++) nn += w[i] * w[i];
      nn = Math.sqrt(nn) + 1e-12;
      v = Array.from(w, x => x / nn);
    }
    let num = 0;
    for (let i = 0; i < n; i++) { let s2 = 0; for (let j = 0; j < n; j++) s2 += Lm[i][j] * v[j]; num += v[i] * s2; }
    return { l2: Math.max(0, num), v2: v };
  }

  let cachedIp = 0;
  function step() {
    tick++;
    let Ip = 0;
    edges.forEach(([i, j]) => Ip += Math.cos(th[j] - th[i]));
    Ip = Math.max(0, Ip / edges.length);
    if (tick % 40 === 1) {
      const res = computeL2();
      l2 = res.l2;
      if (!l20) l20 = l2;
      const sens = edges.map(([i, j]) => (res.v2[i] - res.v2[j]) * (res.v2[i] - res.v2[j]));
      const mean = sens.reduce((a, b) => a + b, 0) / sens.length;
      S = sens.map(s2 => s2 - mean);
      cachedIp = Ip;
    }
    const acc = new Float64Array(n);
    edges.forEach(([i, j], b) => {
      const s = Math.sin(th[j] - th[i]);
      acc[i] += Ks[b] * s; acc[j] -= Ks[b] * s;
      const c = Math.cos(th[j] - th[i]);
      let dK = eta * (R0(Math.max(0, Ks[b])) * c - 2 * Ks[b] / r);
      if (useF && S) dK += etaS * cachedIp * S[b];
      Ks[b] = Math.max(0, Ks[b] + dK * dt);
    });
    for (let i = 0; i < n; i++) th[i] += (om[i] + acc[i]) * dt;
  }

  const pos = [];
  for (let i = 0; i < 4; i++) pos.push([150 + 75 * Math.cos(i * Math.PI / 2 + 0.4), 150 + 75 * Math.sin(i * Math.PI / 2 + 0.4)]);
  for (let i = 0; i < 4; i++) pos.push([520 + 75 * Math.cos(i * Math.PI / 2 + 1.2), 150 + 75 * Math.sin(i * Math.PI / 2 + 1.2)]);

  function draw() {
    for (let s = 0; s < 6; s++) step();
    if (tick % 24 < 6) { l2hist.push(l2); if (l2hist.length > 300) l2hist.shift(); }

    ctx.clearRect(0, 0, W, H);
    edges.forEach(([i, j], b) => {
      ctx.save();
      if (b === BR) {
        ctx.strokeStyle = Ks[b] > 0.1 ? palette.orange : palette.burgundy;
        ctx.globalAlpha = Ks[b] > 0.1 ? 0.95 : 0.85;
      } else {
        ctx.strokeStyle = palette.axis;
        ctx.globalAlpha = Math.min(1, Ks[b] / 2.5) * 0.7 + 0.1;
      }
      ctx.lineWidth = 0.6 + Math.min(1, Ks[b] / 3) * 4.5;
      ctx.beginPath(); ctx.moveTo(pos[i][0], pos[i][1]); ctx.lineTo(pos[j][0], pos[j][1]); ctx.stroke();
      ctx.restore();
    });
    for (let i = 0; i < n; i++) {
      const br = (Math.cos(th[i]) + 1) / 2;
      ctx.fillStyle = `rgb(${40 + br * 215}, ${40 + br * 170}, ${50 + br * 80})`;
      ctx.beginPath(); ctx.arc(pos[i][0], pos[i][1], 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('the bridge', 335, 130);

    const sx = 90, sy = 285, sw = 500, sh = 80;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, sw, sh);
    ctx.fillText('λ₂ — algebraic connectivity, live', sx + sw / 2, sy - 8);
    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2;
    ctx.beginPath();
    const lmax = Math.max(1.1, ...l2hist);
    l2hist.forEach((v, i) => {
      const x = sx + (i / 299) * sw, y = sy + sh - (v / lmax) * (sh - 8);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();

    let Ip = 0;
    edges.forEach(([i, j]) => Ip += Math.cos(th[j] - th[i]));
    Ip = Math.max(0, Ip / edges.length);
    const C = Ip * Math.min(1, l20 ? l2 / l20 : 0);
    readout.textContent = `bridge K = ${Ks[BR].toFixed(2)} · λ₂ = ${l2.toFixed(2)} · connectivity score = ${C.toFixed(2)}${useF ? ' · structural channel ON' : ''}`;
  }

  runWhenVisible(canvas, draw);
})();
