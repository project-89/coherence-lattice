import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 06: Phase-Locked Memory & Networked Phase Dynamics (PLM / NPD)
   Associative phase-locked oscillator manifolds and adaptive coupling basins.
   ================================================================ */

import {
  palette, setupHiDPICanvas, makeTunable, coherenceMetrics,
  drawMetricsStrip, runWhenVisible
} from '../common.js';

function initPlm1() {
  const c = document.getElementById('c-plm1');
  if (!c) return;
  const N = 16, th = new Float64Array(N), w = new Float64Array(N);
  const K = Array.from({ length: N }, () => new Float64Array(N));
  const target = [0, 0, 0, 0, 0, 0, 0, 0, Math.PI, Math.PI, Math.PI, Math.PI, Math.PI, Math.PI, Math.PI, Math.PI];

  function setup(coupled) {
    for (let i = 0; i < N; i++) {
      th[i] = Math.random() * 6.28;
      w[i] = 1.0 + (Math.random() - 0.5) * 0.4;
      for (let j = 0; j < N; j++) {
        if (i === j) K[i][j] = 0;
        else {
          const same = Math.cos(target[i] - target[j]) > 0;
          K[i][j] = coupled ? (same ? 0.5 : -0.3) : 0.0;
        }
      }
    }
  }
  setup(false);

  const btnC = document.getElementById('btn-p1-couple');
  const btnS = document.getElementById('btn-p1-scramble');
  if (btnC) btnC.addEventListener('click', () => setup(true));
  if (btnS) btnS.addEventListener('click', () => setup(false));

  const ctx = setupHiDPICanvas(c, 520, 170);
  const ro = document.getElementById('r-plm1');
  const dth = new Float64Array(N);
  let last = performance.now();

  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const sub = 4, sdt = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < N; i++) {
        let sum = w[i];
        for (let j = 0; j < N; j++) sum += K[i][j] * Math.sin(th[j] - th[i]);
        dth[i] = sum;
      }
      for (let i = 0; i < N; i++) th[i] += dth[i] * sdt;
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 520, 170);

    const gx = 55, gy = 30, sx = 54, sy = 40;
    const pts = [];
    for (let i = 0; i < N; i++) {
      pts.push([gx + (i % 8) * sx, gy + Math.floor(i / 8) * sy]);
    }
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        if (Math.abs(K[i][j]) < 0.05) continue;
        ctx.strokeStyle = K[i][j] > 0 ? P.green : P.vortex;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < N; i++) {
      const [px, py] = pts[i];
      const hue = (((th[i] % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 360;
      ctx.fillStyle = `hsl(${hue}, 65%, 52%)`;
      ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = P.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(th[i]) * 9, py - Math.sin(th[i]) * 9); ctx.stroke();
    }

    let m = 0;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const sTarget = Math.cos(target[i] - target[j]);
        const sCur = Math.cos(th[i] - th[j]);
        m += sTarget * sCur;
      }
    }
    m /= (N * (N - 1) / 2);

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Overlap with stored pattern:', 55, 134);
    ctx.fillStyle = P.grid;
    ctx.fillRect(55, 142, 410, 14);
    ctx.fillStyle = Math.abs(m) > 0.7 ? P.green : P.accent;
    ctx.fillRect(55, 142, 410 * Math.min(1, Math.abs(m)), 14);

    if (ro) {
      ro.innerHTML = `<span>|m| = <strong>${Math.abs(m).toFixed(2)}</strong></span><span>${Math.abs(m) > 0.8 ? 'Basin locked into stored phase configuration' : 'Uncoupled / drifting'}</span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initNarrative() {
  const c = document.getElementById('c-mem');
  if (!c) return;

  const L = 8, N = L * L;
  const th = new Float64Array(N), K = Array.from({ length: N }, () => new Float64Array(N));

  const P_CROSS = new Array(N).fill(0).map((_, i) => {
    const x = i % L, y = Math.floor(i / L);
    return (x === 3 || x === 4 || y === 3 || y === 4) ? 0 : Math.PI;
  });
  const P_DIAG = new Array(N).fill(0).map((_, i) => {
    const x = i % L, y = Math.floor(i / L);
    return (Math.abs(x - y) <= 1 || Math.abs(x + y - 7) <= 1) ? 0 : Math.PI;
  });
  const P_BORDER = new Array(N).fill(0).map((_, i) => {
    const x = i % L, y = Math.floor(i / L);
    return (x === 0 || x === 7 || y === 0 || y === 7) ? 0 : Math.PI;
  });

  function imprintPatterns(list) {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        if (i === j) { K[i][j] = 0; continue; }
        let s = 0;
        for (const p of list) s += Math.cos(p[i] - p[j]);
        K[i][j] = s / (N * 0.25);
      }
    }
  }

  let step = 0;
  const STEPS = [
    {
      title: 'Step 1 of 5 · Fresh field — all couplings near zero, phases arbitrary',
      caption: 'Before any pattern is imprinted, bonds carry zero associative weights (K_ij = 0). Oscillators wander at arbitrary phases.',
      init: () => {
        for (let i = 0; i < N; i++) { th[i] = Math.random() * 6.28; for (let j = 0; j < N; j++) K[i][j] = 0; }
      }
    },
    {
      title: 'Step 2 of 5 · Clamp a cross pattern (plus) onto the 8×8 lattice',
      caption: 'An external signal holds the 64 oscillators in the cross configuration: amber = phase 0, teal = phase π.',
      init: () => {
        for (let i = 0; i < N; i++) th[i] = P_CROSS[i];
        imprintPatterns([]);
      }
    },
    {
      title: 'Step 3 of 5 · Local alignment carves K_ij = ⟨cos(θ_i − θ_j)⟩ into the bonds',
      caption: 'Each bond reads the relative phase between its two ends. Same-phase pairs turn green (K > 0); opposite-phase pairs turn red (K < 0).',
      init: () => {
        for (let i = 0; i < N; i++) th[i] = P_CROSS[i];
        imprintPatterns([P_CROSS]);
      }
    },
    {
      title: 'Step 4 of 5 · Corrupt half the grid with uniform noise — then release',
      caption: 'K_ij stays frozen as the riverbed. Unconstrained Kuramoto flow pulls the corrupted oscillators back into the intact cross.',
      init: () => {
        imprintPatterns([P_CROSS]);
        for (let i = 0; i < N; i++) th[i] = (i % L < 4) ? P_CROSS[i] : Math.random() * 6.28;
      }
    },
    {
      title: 'Step 5 of 5 · Three non-orthogonal patterns superposed in the same matrix',
      caption: 'Summing K_ij over Plus, Cross (×), and Border embeds three distinct attractor basins in the exact same 64 oscillators.',
      init: () => {
        imprintPatterns([P_CROSS, P_DIAG, P_BORDER]);
        for (let i = 0; i < N; i++) th[i] = P_DIAG[i] + (Math.random() - 0.5) * 1.1;
      }
    }
  ];

  const titleEl = document.getElementById('mem-title');
  const capEl = document.getElementById('mem-caption');
  const dots = document.querySelectorAll('.story-dot');

  function applyStep(idx) {
    step = ((idx % STEPS.length) + STEPS.length) % STEPS.length;
    STEPS[step].init();
    if (titleEl) titleEl.textContent = STEPS[step].title;
    if (capEl) capEl.textContent = STEPS[step].caption;
    dots.forEach((d, i) => d.classList.toggle('active', i === step));
  }

  dots.forEach((d, i) => d.addEventListener('click', () => applyStep(i)));
  const bPrev = document.getElementById('btn-mem-prev');
  const bNext = document.getElementById('btn-mem-next');
  if (bPrev) bPrev.addEventListener('click', () => applyStep(step - 1));
  if (bNext) bNext.addEventListener('click', () => applyStep(step + 1));
  applyStep(0);

  const ctx = setupHiDPICanvas(c, 580, 260);
  const dth = new Float64Array(N);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (step >= 3) {
      const sub = 4, sdt = dt / sub;
      for (let s = 0; s < sub; s++) {
        for (let i = 0; i < N; i++) {
          let sum = 0;
          for (let j = 0; j < N; j++) sum += K[i][j] * Math.sin(th[j] - th[i]);
          dth[i] = sum;
        }
        for (let i = 0; i < N; i++) th[i] += dth[i] * sdt;
      }
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 580, 260);

    const gx = 32, gy = 26, cs = 26;
    for (let i = 0; i < N; i++) {
      const x = i % L, y = Math.floor(i / L);
      const px = gx + x * cs, py = gy + y * cs;
      const cos0 = Math.cos(th[i]);
      ctx.fillStyle = cos0 > 0.25 ? P.seriesA : (cos0 < -0.25 ? P.seriesB : P.axis);
      ctx.beginPath(); ctx.arc(px + cs / 2, py + cs / 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px + cs / 2, py + cs / 2);
      ctx.lineTo(px + cs / 2 + Math.cos(th[i]) * 8, py + cs / 2 - Math.sin(th[i]) * 8);
      ctx.stroke();
    }

    const mx = 278, my = 26, mw = 210, mh = 210;
    const cellM = mw / 16;
    for (let a = 0; a < 16; a++) {
      for (let b = 0; b < 16; b++) {
        const kv = K[a * 4][b * 4] * 4;
        ctx.fillStyle = kv > 0.02 ? P.green : (kv < -0.02 ? P.vortex : P.grid);
        ctx.globalAlpha = Math.min(1, 0.2 + Math.abs(kv) * 2.5);
        ctx.fillRect(mx + b * cellM, my + a * cellM, cellM - 0.5, cellM - 0.5);
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.textSoft;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('Phase grid (8×8)', gx, 250);
    ctx.fillText('Coupling tensor K_ij sample', mx, 250);
  }
  runWhenVisible(c, frame);
}

function initPlay() {
  const c = document.getElementById('c-play');
  if (!c) return;
  const L = 12, N = L * L;
  const th = new Float64Array(N);
  const K = Array.from({ length: N }, () => new Float64Array(N));

  const PATS = {
    plus: (i) => { const x = i % L, y = Math.floor(i / L); return (x === 5 || x === 6 || y === 5 || y === 6) ? 0 : Math.PI; },
    ring: (i) => { const x = i % L, y = Math.floor(i / L); const r = Math.hypot(x - 5.5, y - 5.5); return (r >= 2.2 && r <= 4.3) ? 0 : Math.PI; },
    diag: (i) => { const x = i % L, y = Math.floor(i / L); return (Math.abs(x - y) <= 1.2 || Math.abs(x + y - 11) <= 1.2) ? 0 : Math.PI; },
    checker: (i) => { const x = i % L, y = Math.floor(i / L); return ((Math.floor(x / 3) + Math.floor(y / 3)) % 2 === 0) ? 0 : Math.PI; }
  };

  let activePats = ['plus', 'ring', 'diag'];
  const patArrays = {};
  for (const key of Object.keys(PATS)) {
    patArrays[key] = new Array(N).fill(0).map((_, i) => PATS[key](i));
  }

  function rebuildK() {
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        if (i === j) { K[i][j] = 0; continue; }
        let s = 0;
        for (const p of activePats) s += Math.cos(patArrays[p][i] - patArrays[p][j]);
        K[i][j] = s / (N * 0.2);
      }
    }
  }
  rebuildK();

  function cue(name, noise = 0.25) {
    const p = patArrays[name];
    for (let i = 0; i < N; i++) {
      th[i] = (Math.random() < noise) ? Math.random() * 6.28 : p[i] + (Math.random() - 0.5) * 0.2;
    }
  }
  cue('plus', 0.3);

  let gain = 1.0;
  const gEl = document.getElementById('t-play-g');
  if (gEl) makeTunable(gEl, { min: 0.2, max: 2.2, step: 0.05, value: 1.0, format: (v) => v.toFixed(2), onChange: (v) => { gain = v; } });

  document.querySelectorAll('[data-cue]').forEach((b) => {
    b.addEventListener('click', () => cue(b.getAttribute('data-cue'), 0.35));
  });
  const btnScramble = document.getElementById('btn-play-rand');
  if (btnScramble) btnScramble.addEventListener('click', () => {
    for (let i = 0; i < N; i++) th[i] = Math.random() * 6.28;
  });

  const ctx = setupHiDPICanvas(c, 580, 290);
  const ro = document.getElementById('r-play');
  const hist = [];
  const dth = new Float64Array(N);
  let last = performance.now();

  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const sub = 4, sdt = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < N; i++) {
        let sum = 0;
        for (let j = 0; j < N; j++) sum += K[i][j] * Math.sin(th[j] - th[i]);
        dth[i] = gain * sum;
      }
      for (let i = 0; i < N; i++) th[i] += dth[i] * sdt;
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 580, 290);

    const gx = 24, gy = 20, cs = 20;
    for (let i = 0; i < N; i++) {
      const x = i % L, y = Math.floor(i / L);
      const px = gx + x * cs, py = gy + y * cs;
      const cv = Math.cos(th[i]);
      ctx.fillStyle = cv > 0.2 ? P.seriesA : (cv < -0.2 ? P.seriesB : P.axis);
      ctx.fillRect(px, py, cs - 2, cs - 2);
    }

    // Overlap bars on the right
    const bx = 290, bw = 260;
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Overlap |m_μ| with imprinted patterns', bx, 32);

    const overlaps = {};
    activePats.forEach((name, idx) => {
      const p = patArrays[name];
      let sum = 0;
      for (let i = 0; i < N; i++) sum += Math.cos(th[i] - p[i]);
      const m = Math.abs(sum / N);
      overlaps[name] = m;
      const y = 48 + idx * 34;
      ctx.fillStyle = P.textSoft;
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(name.padEnd(7), bx, y + 14);
      ctx.fillStyle = P.grid;
      ctx.fillRect(bx + 62, y + 4, bw - 108, 13);
      ctx.fillStyle = m > 0.7 ? P.green : P.accent;
      ctx.fillRect(bx + 62, y + 4, (bw - 108) * Math.min(1, m), 13);
      ctx.fillStyle = P.text;
      ctx.fillText(m.toFixed(2), bx + bw - 38, y + 14);
    });

    const metrics = coherenceMetrics(th, L);
    hist.push(metrics.C);
    if (hist.length > 90) hist.shift();
    drawMetricsStrip(ctx, 290, 170, 260, 102, metrics, hist);

    if (ro) {
      ro.innerHTML =
        `<span><code>I_pos</code> = ${metrics.Ipos.toFixed(2)}</span>` +
        `<span><code>ρ</code> = ${metrics.rho.toFixed(2)}</span>` +
        `<span><code>C</code> = <strong>${metrics.C.toFixed(3)}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  initPlm1();
  initNarrative();
  initPlay();
});
