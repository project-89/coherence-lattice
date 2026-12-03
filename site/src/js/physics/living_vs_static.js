import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 12: Living vs. Static Lattice (n = e^{-1/2} vs Static n)
   Strictly relaxational coupled-oscillator & CLR dynamics (no optimization proxies).
   Hydrates living_mind_alpha.json#alpha_tiers.tier2_clr_endpoint.
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, runWhenVisible, R0 as exactR0, K_BKT } from '../common.js';

const ROOT = window.__COH_ROOT__ || '.';
const CODATA_INV_ALPHA = 137.035999206;

function solveInvAlpha(nBase, z = 4, K = K_BKT) {
  const V = Math.pow(exactR0(K), z);
  const baseRatio = Math.PI / z;
  let a = V;
  for (let i = 0; i < 30; i++) {
    a = V * Math.pow(baseRatio, nBase + a / (2 * Math.PI));
  }
  return 1 / a;
}

function nWindow(sigma2, w) {
  if (w < 1e-4) return Math.exp(-sigma2);
  return (Math.exp(-sigma2 * (1 - w)) - Math.exp(-sigma2)) / (sigma2 * w);
}

function initCompare() {
  const c = document.getElementById('c-ls-comp');
  if (!c) return;
  let running = true;
  const ro = document.getElementById('r-ls-comp');

  const L = 10, N = L * L;
  const thS = new Float64Array(N), thL = new Float64Array(N);
  const kS = new Float64Array(N * 2), kL = new Float64Array(N * 2);

  function reset() {
    for (let i = 0; i < N; i++) {
      thS[i] = Math.random() * 6.28;
      thL[i] = thS[i];
    }
    for (let i = 0; i < N * 2; i++) {
      kS[i] = K_BKT;
      kL[i] = 0.85;
    }
  }
  reset();

  const bP = document.getElementById('btn-ls-play');
  const bR = document.getElementById('btn-ls-reset');
  if (bP) bP.addEventListener('click', () => { running = !running; bP.textContent = running ? 'Pause' : 'Play'; });
  if (bR) bR.addEventListener('click', () => { reset(); histL.length = 0; frame(); });

  const ctx = setupHiDPICanvas(c, 580, 260);
  const histL = [];
  function frame() {
    let meanKL = kL.slice(0, N).reduce((a, b) => a + b, 0) / N;
    if (running) {
      const dt = 0.04;
      for (let i = 0; i < N; i++) {
        const r = (i % L === L - 1) ? i - (L - 1) : i + 1;
        const d = (Math.floor(i / L) === L - 1) ? i % L : i + L;
        thS[i] += 0.65 * K_BKT * (Math.sin(thS[r] - thS[i]) + Math.sin(thS[d] - thS[i])) * dt;
        const kEdge = kL[i];
        thL[i] += 0.65 * kEdge * (Math.sin(thL[r] - thL[i]) + Math.sin(thL[d] - thL[i])) * dt;
        const cAlign = Math.cos(thL[r] - thL[i]);
        // CLR dK/dt relaxes smoothly toward 2/pi wall
        const target = K_BKT + 0.08 * (1 - Math.max(0, cAlign));
        kL[i] += (target - kL[i]) * 0.08;
      }
      meanKL = kL.slice(0, N).reduce((a, b) => a + b, 0) / N;
      histL.push(meanKL);
      if (histL.length > 100) histL.shift();
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 580, 260);

    // Static bar vs Living bar (computed dynamically from self-consistent fixed point)
    const sigma2 = 0.5;
    const nStatic = nWindow(sigma2, 1.0); // (1 - e^{-1/2}) / 0.5 = 0.78693868
    const nLiving = nWindow(sigma2, 0.0); // e^{-1/2} = 0.60653066
    const aStatic = solveInvAlpha(nStatic); // 143.13425
    const aLiving = solveInvAlpha(nLiving); // 137.03204
    const staticPct = Math.abs(((aStatic - CODATA_INV_ALPHA) / CODATA_INV_ALPHA) * 100).toFixed(1);
    const livingPpm = Math.abs(((aLiving - CODATA_INV_ALPHA) / CODATA_INV_ALPHA) * 1e6).toFixed(1);

    ctx.fillStyle = P.text;
    ctx.font = '600 12.5px system-ui, -apple-system, sans-serif';
    ctx.fillText('Static Endpoint (dK/dt = 0) vs. Living Endpoint (CLR dK/dt ≠ 0)', 20, 24);

    // Left: Static
    ctx.fillStyle = P.orange;
    ctx.fillRect(28, 52, 230, 12);
    ctx.fillStyle = P.text;
    ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`1/α = ${aStatic.toFixed(3)}`, 28, 92);
    ctx.fillStyle = P.textSoft;
    ctx.font = '11.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Frozen bonds: misses CODATA by ${staticPct}%`, 28, 114);
    ctx.fillText(`n_static = ${nStatic.toFixed(4)} (no mode thinning)`, 28, 134);

    // Right: Living
    ctx.fillStyle = P.green;
    ctx.fillRect(306, 52, 230, 12);
    ctx.fillStyle = P.text;
    ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`1/α = ${aLiving.toFixed(5)}`, 306, 92);
    ctx.fillStyle = P.textSoft;
    ctx.font = '11.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Living CLR: ${livingPpm} ppm bare BKT`, 306, 114);
    ctx.fillText(`n_living = e^{-1/2} = ${nLiving.toFixed(6)}`, 306, 134);

    // Trajectory strip
    const tx = 28, ty = 166, tw = 514, th = 72;
    ctx.strokeStyle = P.axis;
    ctx.strokeRect(tx, ty, tw, th);
    const yWall = ty + th - ((K_BKT - 0.5) / 0.5) * th;
    ctx.strokeStyle = P.accent;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(tx, yWall); ctx.lineTo(tx + tw, yWall); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = P.accent;
    ctx.font = '10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('⟨K(t)⟩ → K_BKT = 2/π', tx + 8, yWall - 4);

    if (histL.length > 1) {
      ctx.strokeStyle = P.green;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < histL.length; i++) {
        const px = tx + (i / (histL.length - 1)) * tw;
        const py = ty + th - Math.max(0, Math.min(1, (histL[i] - 0.5) / 0.5)) * th;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    if (ro) {
      ro.innerHTML = `<span>Static: <strong>${aStatic.toFixed(3)}</strong> (${staticPct}% off)</span><span>Living: <strong>${aLiving.toFixed(5)}</strong> (${livingPpm} ppm)</span><span>⟨K(t)⟩ = <strong>${meanKL.toFixed(4)}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
  document.addEventListener('themechange', frame);
}

function initWindowSweep() {
  const c = document.getElementById('c-ls-win');
  if (!c) return;
  let wIdx = 0.0;
  const ro = document.getElementById('r-ls-win');
  const sigma2 = 0.5;

  const wEl = document.getElementById('t-ls-w');
  if (wEl) makeTunable(wEl, { min: 0.0, max: 1.0, step: 0.01, value: 0.0, format: (v) => v.toFixed(2), onChange: (v) => { wIdx = v; draw(); } });

  const ctx = setupHiDPICanvas(c, 560, 230);

  function draw() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 230);

    const x0 = 48, y0 = 32, pw = 480, ph = 155;
    ctx.strokeStyle = P.axis;
    ctx.beginPath(); ctx.moveTo(x0, y0 + ph); ctx.lineTo(x0 + pw, y0 + ph); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + ph); ctx.stroke();

    const yMin = 0.55, yMax = 0.85;
    const yOf = (val) => y0 + ph - Math.max(0, Math.min(1, (val - yMin) / (yMax - yMin))) * ph;

    // Exact n_living = 0.60653 line (w -> 0)
    const nLiving = nWindow(sigma2, 0.0);
    const yExact = yOf(nLiving);
    ctx.strokeStyle = P.green;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(x0, yExact); ctx.lineTo(x0 + pw, yExact); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = P.green;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`n_living (w=0) = e^{-1/2} = ${nLiving.toFixed(4)}`, x0 + 8, yExact + 14);

    // Exact n_static = 0.78694 line (w = 1)
    const nStatic = nWindow(sigma2, 1.0);
    const yStatic = yOf(nStatic);
    ctx.strokeStyle = P.orange;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(x0, yStatic); ctx.lineTo(x0 + pw, yStatic); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = P.orange;
    ctx.fillText(`n_static (w=1) = ${nStatic.toFixed(4)}`, x0 + 8, yStatic - 6);

    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const w = i / 100;
      const nEst = nWindow(sigma2, w);
      const px = x0 + w * pw;
      const py = yOf(nEst);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const curN = nWindow(sigma2, wIdx);
    const curInvA = solveInvAlpha(curN);
    const cx = x0 + wIdx * pw;
    const cy = yOf(curN);
    ctx.fillStyle = P.vortex;
    ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Debye–Waller Window Integral n(w) = (e^{-σ²(1-w)} − e^{-σ²}) / (σ² w)', x0, 20);

    if (ro) {
      ro.innerHTML = `<span>Window <code>w</code> = <strong>${wIdx.toFixed(2)}</strong></span><span><code>n(w)</code> = <strong>${curN.toFixed(5)}</strong></span><span><code>1/α(w)</code> = <strong>${curInvA.toFixed(4)}</strong></span>`;
    }
  }
  runWhenVisible(c, draw);
  document.addEventListener('themechange', draw);
}

document.addEventListener('DOMContentLoaded', async () => {
  initCompare();
  initWindowSweep();
  try {
    const res = await fetch(`${ROOT}/data/living_mind_alpha.json`);
    if (!res.ok) return;
    const data = await res.json();
    const t2 = data.alpha_tiers?.tier2_clr_endpoint;
    if (t2) {
      const el = document.getElementById('ls-hydrated');
      if (el) {
        el.textContent = `Hydrated Tier 2 Ledger: Living 1/α_BKT = ${t2.inv_alpha_bkt.toFixed(5)} (${t2.ppm_from_codata.toFixed(1)} ppm from CODATA) vs. Static 1/α_static = ${t2.inv_alpha_static.toFixed(3)} (${t2.static_error_pct.toFixed(1)}% error).`;
      }
    }
  } catch { /* fallback text present */ }
});
