import { setupHiDPICanvas, runWhenVisible, palette, R0 } from '../../common.js';
import '../glossary-terms.js';

const r = 5.9;

function Kstar(c) {
  if (c <= 4 / r) return 0;
  let lo = 0, hi = 6;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    (R0(m) * c - 2 * m / r > 0) ? lo = m : hi = m;
  }
  return lo;
}

// ============================================================
// FIG A: (Δθ, K) phase portrait
// ============================================================
(() => {
  const W = 680, H = 430;
  const canvas = document.getElementById('canvas-portrait');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const gapSlider = document.getElementById('pp-gap-slider');
  const gapVal = document.getElementById('pp-gap-val');
  const readout = document.getElementById('pp-readout');

  let gap = parseFloat(gapSlider.value);
  const eta = 0.8, dt = 0.01;
  const px0 = 60, py0 = 30, pw = W - 100, ph = H - 90;
  const Kmax = 3;

  const X = (dth) => px0 + (dth / (2 * Math.PI)) * pw;
  const Y = (K) => py0 + ph - (K / Kmax) * ph;

  let trails = [];
  function seed(dth, K, label = 'Tap') {
    trails.push({ dth, K, label, trail: [[dth, K]], done: '' });
    if (trails.length > 6) trails.shift();
  }
  gapSlider.addEventListener('input', () => { gap = parseFloat(gapSlider.value); gapVal.textContent = gap.toFixed(2); trails = []; });
  document.getElementById('pp-warm').addEventListener('click', () => seed(0.4, 1.5, 'Warm'));
  document.getElementById('pp-cold').addEventListener('click', () => seed(0.4, 0.06, 'Cold'));
  document.getElementById('pp-zero').addEventListener('click', () => seed(0.4, 0, 'Zero'));
  document.getElementById('pp-clear').addEventListener('click', () => { trails = []; readout.textContent = 'Choose a start'; });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (680 / rect.width);
    const my = (e.clientY - rect.top) * (430 / rect.height);
    if (mx < px0 || mx > px0 + pw || my < py0 || my > py0 + ph) return;
    const dth = ((mx - px0) / pw) * 2 * Math.PI;
    const K = (1 - (my - py0) / ph) * Kmax;
    seed(dth, K);
  });

  function flow(dth, K) {
    return [gap - 2 * K * Math.sin(dth), eta * (R0(Math.max(0, K)) * Math.cos(dth) - 2 * K / r)];
  }

  function draw() {
    for (const tr of trails) {
      for (let s = 0; s < 24; s++) {
        const [dd, dK] = flow(tr.dth, tr.K);
        tr.dth += dd * dt; tr.K = Math.max(0, tr.K + dK * dt);
        if (tr.dth > 2 * Math.PI) tr.dth -= 2 * Math.PI;
        if (tr.dth < 0) tr.dth += 2 * Math.PI;
      }
      tr.trail.push([tr.dth, tr.K]);
      if (tr.trail.length > 600) tr.trail.shift();
      const [dd, dKdt] = flow(tr.dth, tr.K);
      if (tr.K < 0.02 && tr.trail.length > 80) tr.done = 'weak';
      else if (Math.abs(dd) < 0.02 && Math.abs(dKdt) < 0.004 && tr.K > 0.3) tr.done = 'near rest';
      else tr.done = '';
    }
    readout.textContent = trails.map(tr => {
      const strength = tr.K > 0 && tr.K < 0.005 ? '<0.005' : tr.K.toFixed(2);
      return `${tr.label} K ${strength}${tr.done ? ' (' + tr.done + ')' : ''}`;
    }).join(' · ') || 'Choose a start';

    ctx.clearRect(0, 0, W, H);

    const a0 = Math.acos(Math.max(-1, Math.min(1, 4 / r)));
    ctx.save();
    ctx.fillStyle = palette.burgundy;
    ctx.globalAlpha = 0.12;
    ctx.fillRect(X(a0), py0, X(2 * Math.PI - a0) - X(a0), ph);
    ctx.restore();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('cos(Δθ) < 4/r   ·   positive links weaken', X(Math.PI), py0 + 16);

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(px0, py0, pw, ph);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif';
    ctx.textAlign = 'center';
    [['aligned', 0.06], ['opposed', Math.PI], ['aligned', 2 * Math.PI - 0.06]].forEach(([lab, v]) => ctx.fillText(lab, X(v), py0 + ph + 16));
    ctx.fillText('Δθ — the phase gap →', px0 + pw / 2, py0 + ph + 32);
    ctx.save();
    ctx.translate(px0 - 34, py0 + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('K — the coupling →', 0, 0);
    ctx.restore();
    ctx.textAlign = 'right';
    [0, 1, 2, 3].forEach(k => ctx.fillText(k.toFixed(0), px0 - 6, Y(k) + 4));

    for (let ix = 0; ix < 22; ix++) for (let iy = 0; iy < 12; iy++) {
      const dth = ((ix + 0.5) / 22) * 2 * Math.PI;
      const K = ((iy + 0.5) / 12) * Kmax;
      const [dd, dK] = flow(dth, K);
      const mag = Math.hypot(dd / (2 * Math.PI) * pw, dK / Kmax * ph);
      const sc = 9 / (mag + 1e-9);
      const x = X(dth), y = Y(K);
      const ux = (dd / (2 * Math.PI)) * pw * sc, uy = -(dK / Kmax) * ph * sc;
      ctx.save();
      ctx.strokeStyle = palette.axis;
      ctx.fillStyle = palette.axis;
      ctx.globalAlpha = 0.28 + 0.5 * Math.min(1, mag / 60);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - ux / 2, y - uy / 2); ctx.lineTo(x + ux / 2, y + uy / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + ux / 2, y + uy / 2, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = palette.green; ctx.lineWidth = 2;
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i <= 300; i++) {
      const dth = (i / 300) * 2 * Math.PI;
      const ks = Kstar(Math.cos(dth));
      if (ks > 0.01 && ks < Kmax) { const x = X(dth), y = Y(ks); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; }
      else pen = false;
    }
    ctx.stroke();

    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2;
    ctx.beginPath(); pen = false;
    for (let i = 1; i < 300; i++) {
      const dth = (i / 300) * 2 * Math.PI;
      const s = Math.sin(dth);
      if (gap > 0 && s > 0) {
        const K = gap / (2 * s);
        if (K < Kmax) { const x = X(dth), y = Y(K); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; }
        else pen = false;
      } else pen = false;
    }
    ctx.stroke();

    if (gap === 0) {
      ctx.beginPath();
      for (const angle of [0, Math.PI, 2 * Math.PI]) {
        ctx.moveTo(X(angle), Y(0)); ctx.lineTo(X(angle), Y(Kmax));
      }
      ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(2 * Math.PI), Y(0)); ctx.stroke();
    }

    let fp = gap === 0 ? 0 : null;
    let prev = gap - 2 * Kstar(Math.cos(0.001)) * Math.sin(0.001);
    for (let i = 2; gap > 0 && i < 200; i++) {
      const dth = (i / 200) * a0;
      const val = gap - 2 * Kstar(Math.cos(dth)) * Math.sin(dth);
      if (prev > 0 !== val > 0) { fp = dth; break; }
      prev = val;
    }
    if (fp !== null) {
      const ks = Kstar(Math.cos(fp));
      ctx.fillStyle = palette.orange;
      ctx.beginPath(); ctx.arc(X(fp), Y(ks), 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
      ctx.fillText('steady gap and link', X(fp) + 10, Y(ks) - 6);
    }

    const cols = [palette.orange, palette.blue, palette.burgundy, palette.purple, palette.green, palette.text];
    trails.forEach((tr, k) => {
      ctx.strokeStyle = cols[k % cols.length]; ctx.lineWidth = 1.8;
      ctx.beginPath();
      let started = false;
      for (let i = 1; i < tr.trail.length; i++) {
        const [d0] = tr.trail[i - 1], [d1, k1] = tr.trail[i];
        if (Math.abs(d1 - d0) > Math.PI) { started = false; continue; }
        const x = X(d1), y = Y(k1);
        if (!started) { ctx.moveTo(X(d0), Y(tr.trail[i - 1][1])); started = true; }
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      const [dl, kl] = tr.trail[tr.trail.length - 1];
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath(); ctx.arc(X(dl), Y(kl), 4, 0, Math.PI * 2); ctx.fill();
    });
  }

  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: 60-bond adaptive ring
// ============================================================
(() => {
  const W = 680, H = 360;
  const canvas = document.getElementById('canvas-population');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('pop-readout');

  const N = 60, dt = 0.05, eta = 0.6;
  let om, th, Ks;
  function newFreqs() { om = Array.from({ length: N }, () => 0.8 + (Math.random() - 0.5) * 1.6); }
  const initial = Array.from({ length: N }, () => Math.random() * Math.PI * 2);
  function reset() { th = initial.slice(); Ks = Array.from({ length: N }, () => 0.6); }
  newFreqs(); reset();

  document.getElementById('pop-reset').addEventListener('click', reset);
  document.getElementById('pop-freqs').addEventListener('click', () => { newFreqs(); reset(); });

  function step() {
    const acc = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const s = Math.sin(th[j] - th[i]);
      acc[i] += Ks[i] * s; acc[j] -= Ks[i] * s;
      const c = Math.cos(th[j] - th[i]);
      Ks[i] = Math.max(0, Ks[i] + eta * (R0(Math.max(0, Ks[i])) * c - 2 * Ks[i] / r) * dt);
    }
    for (let i = 0; i < N; i++) th[i] += (om[i] + acc[i]) * dt;
  }

  function draw() {
    for (let s = 0; s < 8; s++) step();

    ctx.clearRect(0, 0, W, H);
    const cx = 160, cy = 165, R = 110;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2, b = ((i + 1) / N) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.strokeStyle = palette.orange;
      ctx.globalAlpha = Math.min(1, Ks[i] / 2.2) * 0.85 + 0.08;
      ctx.lineWidth = 0.6 + Math.min(1, Ks[i] / 2.2) * 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.lineTo(cx + Math.cos(b) * R, cy + Math.sin(b) * R);
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      const br = (Math.cos(th[i]) + 1) / 2;
      ctx.fillStyle = `rgb(${40 + br * 215}, ${40 + br * 170}, ${50 + br * 80})`;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('the ring — bond brightness = its K', cx, cy + R + 30);

    const hx = 340, hy = 40, hw = 300, hh = 240;
    const bins = new Array(20).fill(0);
    for (const k of Ks) bins[Math.min(19, Math.floor(k / 3 * 20))]++;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(hx, hy, hw, hh);
    const bmax = Math.max(...bins, 8);
    bins.forEach((b, i) => {
      const bw = hw / 20;
      const bh = (b / bmax) * (hh - 10);
      ctx.save();
      ctx.fillStyle = i === 0 ? palette.burgundy : palette.orange;
      ctx.globalAlpha = 0.82;
      ctx.fillRect(hx + i * bw + 1, hy + hh - bh, bw - 2, bh);
      ctx.restore();
    });
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif';
    ctx.textAlign = 'center';
    ctx.fillText('0', hx, hy + hh + 14);
    ctx.fillText('K = 3', hx + hw, hy + hh + 14);
    ctx.fillText('Link counts by strength', hx + hw / 2, hy - 10);

    const dead = Ks.filter(k => k < 0.15).length;
    const alive = Ks.filter(k => k > 0.8);
    const mid = N - dead - alive.length;
    readout.textContent = `Strong ${alive.length} (mean K ${alive.length ? (alive.reduce((a, b) => a + b, 0) / alive.length).toFixed(2) : '—'}) · weak ${dead} · in between ${mid}`;
  }

  runWhenVisible(canvas, draw);
})();
