import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 11: The BKT Wall — Vortex Interaction & Relaxational Free-Energy Flow on V(K).
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, runWhenVisible, K_BKT } from '../common.js';

function initPairForce() {
  const c = document.getElementById('c-force');
  if (!c) return;
  let K = K_BKT;
  let sep = 4.5;
  let running = true;
  const ro = document.getElementById('r-force');

  const kEl = document.getElementById('t-fk');
  let kTunable = null;
  if (kEl) kTunable = makeTunable(kEl, { min: 0.25, max: 1.25, step: 0.01, value: K_BKT, format: (v) => v.toFixed(2), onChange: (v) => { K = v; frame(); } });

  const bP = document.getElementById('btn-f-play');
  const bR = document.getElementById('btn-f-reset');
  const bUnbind = document.getElementById('btn-f-unbind');
  const bBind = document.getElementById('btn-f-bind');
  if (bP) bP.addEventListener('click', () => { running = !running; bP.textContent = running ? 'Pause' : 'Play'; frame(); });
  if (bUnbind) bUnbind.addEventListener('click', () => {
    K = 0.45;
    sep = Math.min(8.5, sep + 1.2);
    if (kTunable) kTunable.value = 0.45;
    frame();
  });
  if (bBind) bBind.addEventListener('click', () => {
    K = 0.95;
    sep = Math.max(0.8, sep - 1.2);
    if (kTunable) kTunable.value = 0.95;
    frame();
  });
  if (bR) bR.addEventListener('click', () => { sep = 4.5; K = K_BKT; if (kTunable) kTunable.value = K_BKT; frame(); });

  const ctx = setupHiDPICanvas(c, 560, 250);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // BKT effective pair stiffness: attractive for K > 2/pi, entropically repulsive for K < 2/pi
    const netStiff = Math.PI * K - 2.0; // >0 binds pair, <0 unbinds pair
    if (running) {
      const f = -netStiff / Math.max(0.8, sep);
      sep = Math.max(0.7, Math.min(8.5, sep + f * dt * 2.2));
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 250);

    // Left: F(R) plot
    const px0 = 42, py0 = 32, pw = 230, ph = 180;
    ctx.strokeStyle = P.axis;
    ctx.beginPath(); ctx.moveTo(px0, py0 + ph); ctx.lineTo(px0 + pw, py0 + ph); ctx.moveTo(px0, py0); ctx.lineTo(px0, py0 + ph); ctx.stroke();

    ctx.strokeStyle = netStiff >= 0 ? P.green : P.vortex;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 1; i <= 100; i++) {
      const r = 0.8 + (i / 100) * 7.8;
      const u = Math.max(-1, Math.min(1.5, (netStiff * Math.log(r)) / 3.0));
      const x = px0 + (i / 100) * pw;
      const y = py0 + ph * 0.5 - u * (ph * 0.36);
      if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = P.text;
    ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
    ctx.fillText('Effective Free Energy F(R)', px0 + 8, 22);

    // Right: Pair animation
    const cx = 420, cy = 132;
    const dx = sep * 14;
    ctx.strokeStyle = netStiff >= 0 ? P.green : P.vortex;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx - dx, cy); ctx.lineTo(cx + dx, cy); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = P.vortex;
    ctx.beginPath(); ctx.arc(cx - dx, cy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.blue;
    ctx.beginPath(); ctx.arc(cx + dx, cy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('+', cx - dx, cy + 4);
    ctx.fillText('−', cx + dx, cy + 4);
    ctx.textAlign = 'left';

    ctx.fillStyle = P.textSoft;
    ctx.font = '11.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(netStiff >= 0 ? 'K > 2/π: pair binds into dipole' : 'K < 2/π: entropy unbinds pair', 318, 40);

    if (ro) {
      ro.innerHTML = `<span><code>K</code> = <strong>${K.toFixed(3)}</strong> (K_BKT = 0.637)</span><span>Separation <code>R</code> = <strong>${sep.toFixed(2)}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initPotentialWell() {
  const c = document.getElementById('c-well');
  if (!c) return;
  let kCur = 0.92;
  let vel = 0;
  let running = true;
  const ro = document.getElementById('r-well');

  // Double/wall potential pinned at K_BKT = 2/pi: sharp topological wall below 2/pi, gentle relaxational slope above
  function V(k) {
    const dk = k - K_BKT;
    if (dk < 0) return 0.12 + 12.0 * dk * dk + 0.35 * Math.pow(-dk, 1.2);
    return 0.12 + 0.55 * dk * dk + 0.18 * dk;
  }
  function dVdk(k) {
    const eps = 1e-4;
    return (V(k + eps) - V(k - eps)) / (2 * eps);
  }

  const btnRoll = document.getElementById('btn-w-roll');
  const btnHigh = document.getElementById('btn-w-high');
  const btnLow = document.getElementById('btn-w-low');
  if (btnRoll) btnRoll.addEventListener('click', () => { running = !running; btnRoll.textContent = running ? 'Pause' : 'Play'; });
  if (btnHigh) btnHigh.addEventListener('click', () => { kCur = 1.05; vel = 0; });
  if (btnLow) btnLow.addEventListener('click', () => { kCur = 0.42; vel = 0; });

  const ctx = setupHiDPICanvas(c, 560, 250);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) {
      const sub = 6, sdt = dt / sub;
      for (let s = 0; s < sub; s++) {
        // Steepest-descent damped relaxational flow on V(K)
        const acc = -dVdk(kCur) - 2.6 * vel;
        vel += acc * sdt;
        kCur = Math.max(0.28, Math.min(1.25, kCur + vel * sdt));
      }
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 250);

    const x0 = 48, y0 = 36, w = 468, h = 175;
    const xOf = (k) => x0 + ((k - 0.25) / 1.05) * w;
    const yOf = (v) => y0 + h - Math.min(1, v / 1.2) * h;

    // Wall marker at K_BKT
    const xWall = xOf(K_BKT);
    ctx.strokeStyle = P.accent;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(xWall, y0); ctx.lineTo(xWall, y0 + h); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = P.accent;
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('K_BKT = 2/π ≈ 0.6366', xWall + 6, y0 + 14);

    // Curve
    ctx.strokeStyle = P.blue;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const k = 0.25 + (i / 140) * 1.05;
      const px = xOf(k), py = yOf(V(k));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Rolling state marker
    const mx = xOf(kCur), my = yOf(V(kCur));
    ctx.fillStyle = P.green;
    ctx.beginPath(); ctx.arc(mx, my, 8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Relaxational Free-Energy Landscape V(K) — pinned at the topological BKT wall', x0, 22);

    if (ro) {
      ro.innerHTML = `<span>Current <code>K</code> = <strong>${kCur.toFixed(4)}</strong></span><span>Wall <code>2/π</code> = 0.6366</span><span><code>ΔK</code> = ${(kCur - K_BKT).toFixed(4)}</span>`;
    }
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  initPairForce();
  initPotentialWell();
});
